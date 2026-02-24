import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect } from "effect"

import { RefreshTokenCommand } from "./refresh-token.command"
import { RefreshTokenHandler } from "./refresh-token.handler"

type RefreshTokenBody = {
  refreshToken: string
}

type RefreshTokenResponse = Awaited<
  ReturnType<RefreshTokenHandler["execute"]>
>

@Controller("auth")
export class RefreshTokenController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("refresh")
  async refresh(@Body() body: RefreshTokenBody) {
    const command = new RefreshTokenCommand(body.refreshToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as RefreshTokenResponse
    const response = await Effect.runPromiseExit(commandExecutionEffect)

    if (response._tag === "Success") {
      return {
        accessToken: response.value.accessToken,
        refreshToken: response.value.refreshToken,
      }
    }

    if (response._tag === "Failure") {
      if (response.cause._tag === "Fail") {
        const errors = response.cause.error
      }
    }
  }
}
