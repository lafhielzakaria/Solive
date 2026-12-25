import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';

export type DailyReportDocument = DailyReport & Document;

@Schema({ timestamps: true })
export class DailyReport {
  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  description: string;

  @Prop({
    type: Date,
    required: true,
    default: Date.now,
  })
  reportDate: Date;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Constructionsite',
    required: true,
  })
  constructionSite: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
  })
  author: Types.ObjectId;
}

export const DailyReportSchema = SchemaFactory.createForClass(DailyReport);
DailyReportSchema.index({ constructionSite: 1, reportDate: -1 });
