import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { ConstructionsiteStatus } from './constructionsiteStatus.js';

export type ConstructionsiteDocument = Constructionsite & Document;

@Schema({ timestamps: true })
export class Constructionsite {
  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  name: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  city: string;

  @Prop({
    type: Date,
    required: true,
  })
  startingDate: Date;

  @Prop({
    type: Date,
    required: true,
  })
  endingDate: Date;

  @Prop({
    type: String,
    enum: ConstructionsiteStatus,
    default: ConstructionsiteStatus.PLANNED,
    required: true,
  })
  status: ConstructionsiteStatus;

  @Prop({
    type: [{ type: SchemaTypes.ObjectId, ref: 'LotTechnique' }],
    default: [],
  })
  lotTechniques: Types.ObjectId[];
}

export const ConstructionsiteSchema = SchemaFactory.createForClass(Constructionsite);
