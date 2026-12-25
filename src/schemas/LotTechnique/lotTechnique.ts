import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { LotTechniqueStatus } from './lotTechniqueStatus.js';

export type LotTechniqueDocument = LotTechnique & Document;

@Schema({ timestamps: true })
export class LotTechnique {
  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  name: string;

  @Prop({
    type: String,
    trim: true,
    default: '',
  })
  description: string;

  @Prop({
    type: Number,
    required: true,
    min: 1,
  })
  order: number;

  @Prop({
    type: String,
    enum: LotTechniqueStatus,
    default: LotTechniqueStatus.PENDING,
    required: true,
  })
  status: LotTechniqueStatus;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Constructionsite',
    required: true,
  })
  constructionSite: Types.ObjectId;

  @Prop({ type: Date })
  startingDate?: Date;

  @Prop({ type: Date })
  endingDate?: Date;
}

export const LotTechniqueSchema = SchemaFactory.createForClass(LotTechnique);
LotTechniqueSchema.index({ constructionSite: 1, order: 1 }, { unique: true });
