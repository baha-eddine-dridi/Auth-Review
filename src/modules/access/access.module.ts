import { Module } from "@nestjs/common"

import { Services } from "../../utils/constants"
import { AccessService } from "./access.service"
import { WhiteListCache } from "./white-list-cache"

@Module({
  exports: [
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
    { provide: Services.ACCESS_TOKEN, useClass: AccessService },
  ],
  providers: [
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
    { provide: Services.ACCESS_TOKEN, useClass: AccessService },
  ],
})
export class AccessModule {}
