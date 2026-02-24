import { Module } from "@nestjs/common"

import { UseCases } from "../../../utils/constants"
import { AccessModule } from "../../access/access.module"
import { EmailModule } from "../../email/email.module"
import { RefreshTokenModule } from "../../refresh/refresh-token.module"
import { UserModule } from "../../user/user.module"
import { GoogleAuthService } from "../google-auth.service"
import { LogoutModule } from "../logout/logout.module"
import { RefreshAuthModule } from "../refresh/refresh-auth.module"
import { LoginController } from "./login.controller"
import { LoginWithGoogleHandler } from "./login-with-google.handler"

@Module({
  controllers: [LoginController],
  imports: [
    AccessModule,
    EmailModule,
    RefreshTokenModule,
    UserModule,
    LogoutModule,
    RefreshAuthModule,
  ],
  providers: [
    GoogleAuthService,
    { provide: UseCases.LOGIN, useClass: LoginWithGoogleHandler },
  ],
})
export class LoginModule {}

