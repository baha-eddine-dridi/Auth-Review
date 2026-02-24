import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Repositories } from "src/utils/constants"

import { User, UserSchema } from "database/mongodb/models/user"
import { UserRepository } from "./infrastructure/user.repository"

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  exports: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
  ],
})
export class UserModule {}
