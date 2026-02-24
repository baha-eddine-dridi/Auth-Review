import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect } from "effect"

import { LoginWithGoogleCommand } from "./login-with-google.command"
import { LoginWithGoogleHandler } from "./login-with-google.handler"

type LoginWithGoogleBody = {
  googleToken: string
}

type LoginWithGoogleResponse = Awaited<
  ReturnType<LoginWithGoogleHandler["execute"]>
>

@Controller("auth")
export class LoginController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("login/google")
  async loginWithGoogle(@Body() body: LoginWithGoogleBody) {
    const command = new LoginWithGoogleCommand(body.googleToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as LoginWithGoogleResponse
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

