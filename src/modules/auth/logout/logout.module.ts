import { Module } from "@nestjs/common"

import { UseCases } from "../../../utils/constants"
import { AccessModule } from "../../access/access.module"
import { RefreshTokenModule } from "../../refresh/refresh-token.module"
import { LogoutController } from "./logout.controller"
import { LogoutHandler } from "./logout.handler"

@Module({
  controllers: [LogoutController],
  imports: [AccessModule, RefreshTokenModule],
  providers: [{ provide: UseCases.LOGOUT, useClass: LogoutHandler }],
})
export class LogoutModule {}
