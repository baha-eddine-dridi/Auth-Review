import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

@Schema({
  _id: true,
  collection: "users",
  timestamps: true,
})
export class User {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ required: true, type: String })
  avatar: string

  @Prop({
    default: mongoose.now(),
    type: Date,
  })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: true, type: String })
  email: string

  @Prop({ required: true, type: String })
  fullName: string

  @Prop({
    enum: ["google"],
    required: true,
    type: String,
  })
  provider: string

  @Prop({ required: true, type: String })
  role: string

  @Prop({
    enum: ["active", "suspended"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const UserSchema = SchemaFactory.createForClass(User)
export const UserModel = mongoose.model("users", UserSchema)
