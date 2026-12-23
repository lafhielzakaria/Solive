import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
export type UserDocument = Report & Document;
@Schema({
    timestamps: true,
})
export class Report {
    @Prop({ type: SchemaTypes.ObjectId })
    id: Types.ObjectId
    @Prop({
        type: String,
        required: true,
        trim: true,
    })
    description: string;

    @Prop({
        type: String,
        required: true,
        unique: true,
        lowercase: true,
    })
    city: string;
    @Prop({
        type: Number,
        required: true,
        unique: true,
        lowercase: true,
    })
    StartingDate: Number;
    @Prop({
        type: Number,
        required: true,
        unique: true,
        lowercase: true,
    })
    EndingDate: Number;
}
export const UserSchema = SchemaFactory.createForClass(Report);