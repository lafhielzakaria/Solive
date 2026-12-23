import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { ConstructionsiteStatus } from './constructionsiteStatus.js';
export type UserDocument = Constructionsite & Document;
@Schema({
    timestamps: true,
})
export class Constructionsite {
    @Prop({ type: SchemaTypes.ObjectId })
    id: Types.ObjectId
    @Prop({
        type: String,
        required: true,
        trim: true,
    })
    name: string;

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
    @Prop({
        enum: ConstructionsiteStatus,
        required: true,
        type: String,
    })
    role: ConstructionsiteStatus;
}
export const UserSchema = SchemaFactory.createForClass(Constructionsite);