import { Types } from "mongoose"

import { UserModel } from "../models/user"

export async function seedUsers() {
  await UserModel.create([
    {
      _id: new Types.ObjectId("5b9f4f6c9f5c9f6c9f5c9f5c"),
      avatar:
        "https://ui-avatars.com/api/?name=Fedi+Abdouli&background=9810fa&color=fff",
      email: "fedi.abd01@gmail.com",
      fullName: "Fedi Abdouli",
      provider: "google",
      role: "admin",
      status: "active",
    },
  ])
}
