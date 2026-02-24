/* eslint-disable @typescript-eslint/no-this-alias */
import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Services } from "src/utils/constants"

import { WhiteListCache } from "../../access/white-list-cache"
import { RefreshTokenCache } from "../../refresh/refresh-token-cache"
import { LogoutCommand } from "./logout.command"

@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand> {
  constructor(
    @Inject(Services.WHITE_LIST_CACHE)
    private readonly whiteListCache: WhiteListCache,
    @Inject(Services.REFRESH_TOKEN_CACHE)
    private readonly refreshTokenCache: RefreshTokenCache,
  ) {}

  async execute(command: LogoutCommand) {
    const { userId, refreshToken, accessToken } = command
    const self = this

    return Effect.gen(function* (_) {
      yield* _(self.whiteListCache.remove(userId, accessToken))
      yield* _(self.refreshTokenCache.remove(refreshToken))
    })
  }
}
