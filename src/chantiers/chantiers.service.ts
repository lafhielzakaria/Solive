import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  FilterQuery,
  isValidObjectId,
  Model,
  Types,
} from 'mongoose';
import { User, UserDocument } from '../schemas/User/user.js';
import { UserRole } from '../schemas/User/userRole.js';
import { Chantier, ChantierDocument } from '../schemas/Chantier/chantier.js';
import { ChantierStatus } from '../schemas/Chantier/chantierStatus.js';
import { CreateChantierDto } from './dto/create-chantier.dto.js';
import { UpdateChantierDto } from './dto/update-chantier.dto.js';

export interface CurrentUser {
  _id: string;
  role: UserRole;
}

export interface ChantierFilters {
  page?: string;
  limit?: string;
  statut?: string;
  ville?: string;
}

const statuses = Object.values(ChantierStatus);

@Injectable()
export class ChantiersService {
  constructor(
    @InjectModel(Chantier.name)
    private readonly chantiersModel: Model<ChantierDocument>,
    @InjectModel(User.name)
    private readonly usersModel: Model<UserDocument>,
  ) {}

  async create(dto: CreateChantierDto) {
    const data = this.validateFields(dto, true);
    const chefChantier = await this.resolveChef(dto.chefChantierId);
    const chantier = await this.chantiersModel.create({
      ...data,
      chefChantier,
    });
    return this.populateChantier(chantier._id);
  }

  async findAll(filters: ChantierFilters, user: CurrentUser) {
    const page = this.parsePositiveInteger(filters.page, 1, 'page');
    const limit = Math.min(
      this.parsePositiveInteger(filters.limit, 10, 'limit'),
      100,
    );

    const query: FilterQuery<Chantier> = {};
    if (filters.statut) {
      if (!statuses.includes(filters.statut as ChantierStatus)) {
        throw new BadRequestException('Invalid chantier status');
      }
      query.statut = filters.statut as ChantierStatus;
    }
    if (filters.ville?.trim()) {
      query.ville = { $regex: this.escapeRegex(filters.ville.trim()), $options: 'i' };
    }
    if (user.role === UserRole.SiteManager) {
      if (!isValidObjectId(user._id)) {
        throw new ForbiddenException('Invalid authenticated user');
      }
      query.chefChantier = new Types.ObjectId(user._id);
    }

    const [items, total] = await Promise.all([
      this.chantiersModel
        .find(query)
        .populate('chefChantier', 'name email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.chantiersModel.countDocuments(query).exec(),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string, user: CurrentUser) {
    const chantier = await this.findById(id);
    this.assertCanRead(chantier, user);
    return this.populateChantier(chantier._id);
  }

  async update(id: string, dto: UpdateChantierDto) {
    const chantier = await this.findById(id);
    const updates = this.validateFields(dto, false);

    if (dto.chefChantierId !== undefined) {
      chantier.chefChantier = await this.resolveChef(dto.chefChantierId);
    }
    Object.assign(chantier, updates);

    if (chantier.dateFin < chantier.dateDebut) {
      throw new BadRequestException('dateFin must be after or equal to dateDebut');
    }

    if (Object.keys(updates).length === 0 && dto.chefChantierId === undefined) {
      throw new BadRequestException('Provide at least one field to update');
    }

    await chantier.save();
    return this.populateChantier(chantier._id);
  }

  async remove(id: string) {
    const chantier = await this.findById(id);
    await chantier.deleteOne();
    return { message: 'Chantier deleted successfully' };
  }

  private async findById(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid chantier id');
    }
    const chantier = await this.chantiersModel.findById(id).exec();
    if (!chantier) throw new NotFoundException('Chantier not found');
    return chantier;
  }

  private async populateChantier(id: Types.ObjectId) {
    const chantier = await this.chantiersModel
      .findById(id)
      .populate('chefChantier', 'name email role')
      .exec();
    if (!chantier) throw new NotFoundException('Chantier not found');
    return chantier;
  }

  private assertCanRead(chantier: ChantierDocument, user: CurrentUser) {
    if (
      user.role === UserRole.SiteManager &&
      chantier.chefChantier?.toString() !== user._id
    ) {
      throw new ForbiddenException('You are not assigned to this chantier');
    }
  }

  private async resolveChef(id?: string | null): Promise<Types.ObjectId | null> {
    if (id === undefined || id === null || id === '') return null;
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid chefChantierId');
    }
    const chef = await this.usersModel.findById(id).exec();
    if (!chef) throw new NotFoundException('Chef de chantier not found');
    if (chef.role !== UserRole.SiteManager) {
      throw new BadRequestException('Assigned user must have the SiteManager role');
    }
    return new Types.ObjectId(id);
  }

  private validateFields(
    input: CreateChantierDto | UpdateChantierDto,
    creating: boolean,
  ): Partial<Chantier> {
    const result: Partial<Chantier> = {};
    const source = input as Record<string, unknown>;

    for (const field of ['nom', 'ville'] as const) {
      const value = source[field];
      if (value === undefined && !creating) continue;
      if (typeof value !== 'string' || !value.trim()) {
        throw new BadRequestException(`${field} is required and must be a non-empty string`);
      }
      result[field] = value.trim();
    }

    if (source.description !== undefined) {
      if (typeof source.description !== 'string') {
        throw new BadRequestException('description must be a string');
      }
      result.description = source.description.trim();
    } else if (creating) {
      result.description = '';
    }

    for (const field of ['dateDebut', 'dateFin'] as const) {
      const value = source[field];
      if (value === undefined && !creating) continue;
      if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
        throw new BadRequestException(`${field} must be a valid date`);
      }
      result[field] = new Date(value);
    }

    const dateDebut = result.dateDebut;
    const dateFin = result.dateFin;
    if (dateDebut && dateFin && dateFin < dateDebut) {
      throw new BadRequestException('dateFin must be after or equal to dateDebut');
    }

    if (source.statut !== undefined) {
      if (
        typeof source.statut !== 'string' ||
        !statuses.includes(source.statut as ChantierStatus)
      ) {
        throw new BadRequestException('Invalid chantier status');
      }
      result.statut = source.statut as ChantierStatus;
    } else if (creating) {
      result.statut = ChantierStatus.PLANIFIE;
    }

    return result;
  }

  private parsePositiveInteger(value: string | undefined, fallback: number, field: string) {
    if (value === undefined) return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new BadRequestException(`${field} must be a positive integer`);
    }
    return parsed;
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
