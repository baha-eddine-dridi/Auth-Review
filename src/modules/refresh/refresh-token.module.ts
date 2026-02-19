import { Module } from "@nestjs/common"

import { Services } from "../../utils/constants"
import { RefreshTokenService } from "./refresh-token.service"
import { RefreshTokenCache } from "./refresh-token-cache"

@Module({
  exports: [
    { provide: Services.REFRESH_TOKEN, useClass: RefreshTokenService },
    { provide: Services.REFRESH_TOKEN_CACHE, useClass: RefreshTokenCache },
  ],
  providers: [
    { provide: Services.REFRESH_TOKEN, useClass: RefreshTokenService },
    { provide: Services.REFRESH_TOKEN_CACHE, useClass: RefreshTokenCache },
  ],
})
export class RefreshTokenModule {}
