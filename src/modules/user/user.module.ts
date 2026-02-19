import { Module } from "@nestjs/common"
import { Repositories } from "src/utils/constants"

import { UserRepository } from "./infrastructure/user.repository"

@Module({
  exports: [
    {
      provide: Repositories.USER,
      useClass: UserRepository,
    },
  ],
  providers: [
    {
      provide: Repositories.USER,
      useClass: UserRepository,
    },
  ],
})
export class UserModule {}
