import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../User/user.js';
import { ChantierStatus } from './chantierStatus.js';

export type ChantierDocument = HydratedDocument<Chantier>;

@Schema({ timestamps: true })
export class Chantier {
  @Prop({ type: String, required: true, trim: true })
  nom: string;

  @Prop({ type: String, default: '', trim: true })
  description: string;

  @Prop({ type: String, required: true, trim: true })
  ville: string;

  @Prop({ type: Date, required: true })
  dateDebut: Date;

  @Prop({ type: Date, required: true })
  dateFin: Date;

  @Prop({
    type: String,
    enum: ChantierStatus,
    default: ChantierStatus.PLANIFIE,
    required: true,
  })
  statut: ChantierStatus;

  @Prop({ type: Types.ObjectId, ref: User.name, default: null })
  chefChantier: Types.ObjectId | null;
}

export const ChantierSchema = SchemaFactory.createForClass(Chantier);
