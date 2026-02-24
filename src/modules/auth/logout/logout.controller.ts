import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect } from "effect"

import { LogoutCommand } from "./logout.command"
import { LogoutHandler } from "./logout.handler"

type LogoutBody = {
  userId: string
  refreshToken: string
}

type LogoutResponse = Awaited<ReturnType<LogoutHandler["execute"]>>

@Controller("auth")
export class LogoutController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("logout")
  async logout(
    @Body() body: LogoutBody,
    @Headers("authorization") authorization: string,
  ) {
    const accessToken = authorization?.replace("Bearer ", "") ?? ""
    const command = new LogoutCommand(body.userId, body.refreshToken, accessToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as LogoutResponse
    const response = await Effect.runPromiseExit(commandExecutionEffect)

    if (response._tag === "Success") {
      return { success: true }
    }

    if (response._tag === "Failure") {
      if (response.cause._tag === "Fail") {
        const errors = response.cause.error
      }
    }
  }
}
