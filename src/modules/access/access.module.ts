import { Module } from "@nestjs/common"
import { JwtModule, JwtService } from "@nestjs/jwt"

import { Services } from "../../utils/constants"
import { AccessService } from "./access.service"
import { WhiteListCache } from "./white-list-cache"

@Module({
  imports: [JwtModule.register({})],
  exports: [
    AccessService,
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
  ],
  providers: [
    AccessService,
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
    {
      provide: Services.ACCESS_TOKEN,
      useExisting: JwtService,
    },
  ],
})
export class AccessModule {}
