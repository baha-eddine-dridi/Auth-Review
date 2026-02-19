import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"

import { AccessModule } from "../../access/access.module"
import { EmailModule } from "../../email/email.module"
import { RefreshTokenModule } from "../../refresh/refresh-token.module"
import { UserModule } from "../../user/user.module"
import { GoogleAuthService } from "../google-auth.service"
import { LoginController } from "./login.controller"
import { LoginWithGoogleHandler } from "./login-with-google.handler"

@Module({
  controllers: [LoginController],
  imports: [
    CqrsModule,
    AccessModule,
    EmailModule,
    RefreshTokenModule,
    UserModule,
  ],
  providers: [LoginWithGoogleHandler, GoogleAuthService],
})
export class LoginModule {}
