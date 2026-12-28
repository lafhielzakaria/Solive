import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { isValidObjectId, Model } from 'mongoose';
import { User, UserDocument } from '../schemas/User/user.js';
import { UserRole } from '../schemas/User/userRole.js';

const scrypt = promisify(scryptCallback);
const allowedRoles = Object.values(UserRole);

type UserInput = Record<string, unknown>;

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly usersModel: Model<UserDocument>,
  ) {}

  async create(input: UserInput) {
    const name = this.requiredString(input.name, 'name');
    const email = this.normalizeEmail(input.email);
    const password = this.validatePassword(input.password);
    const role = this.validateRole(input.role);
    const passwordHash = await this.hashPassword(password);

    try {
      const user = await this.usersModel.create({
        name,
        email,
        passwordHash,
        role,
      });
      return this.toSafeUser(user);
    } catch (error) {
      this.throwIfDuplicateEmail(error);
      throw error;
    }
  }

  async findAll() {
    const users = await this.usersModel.find().sort({ createdAt: -1 }).exec();
    return users.map((user) => this.toSafeUser(user));
  }

  async findOne(id: string) {
    const user = await this.findById(id);
    return this.toSafeUser(user);
  }

  async update(id: string, input: UserInput) {
    const user = await this.findById(id);
    const updates: Partial<User> = {};

    if (input.name !== undefined) {
      updates.name = this.requiredString(input.name, 'name');
    }
    if (input.email !== undefined) {
      updates.email = this.normalizeEmail(input.email);
    }
    if (input.role !== undefined) {
      updates.role = this.validateRole(input.role);
    }
    if (input.password !== undefined) {
      updates.passwordHash = await this.hashPassword(
        this.validatePassword(input.password),
      );
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }

    try {
      Object.assign(user, updates);
      await user.save();
      return this.toSafeUser(user);
    } catch (error) {
      this.throwIfDuplicateEmail(error);
      throw error;
    }
  }

  async remove(id: string) {
    const user = await this.findById(id);
    await user.deleteOne();
    return { message: 'User deleted successfully' };
  }

  private async findById(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid user id');
    }

    const user = await this.usersModel.findById(id).exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private requiredString(value: unknown, field: string) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException(`${field} is required`);
    }
    return value.trim();
  }

  private normalizeEmail(value: unknown) {
    const email = this.requiredString(value, 'email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email is required');
    }
    return email;
  }

  private validatePassword(value: unknown) {
    if (typeof value !== 'string' || value.length < 12) {
      throw new BadRequestException(
        'Password must contain at least 12 characters',
      );
    }
    return value;
  }

  private validateRole(value: unknown) {
    if (typeof value !== 'string' || !allowedRoles.includes(value as UserRole)) {
      throw new BadRequestException('Invalid user role');
    }
    return value as UserRole;
  }

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const hash = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${hash.toString('hex')}`;
  }

  private toSafeUser(user: UserDocument) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.get('createdAt'),
      updatedAt: user.get('updatedAt'),
    };
  }

  private throwIfDuplicateEmail(error: unknown): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      throw new ConflictException('Email is already in use');
    }
  }
}
