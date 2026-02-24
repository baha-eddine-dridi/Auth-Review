/* eslint-disable @typescript-eslint/no-this-alias */
import crypto from "node:crypto"

import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories, Services } from "src/utils/constants"

import { AccessService, BaseToken } from "../../access/access.service"
import { EmailJobProducer } from "../../email/email-job.producer"
import { RefreshTokenService } from "../../refresh/refresh-token.service"
import { User } from "../../user/domain/user"
import type { UserRepository } from "../../user/infrastructure/user.repository"
import { GoogleAuthService } from "../google-auth.service"
import { LoginWithGoogleCommand } from "./login-with-google.command"

@CommandHandler(LoginWithGoogleCommand)
export class LoginWithGoogleHandler implements ICommandHandler<LoginWithGoogleCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    private readonly accessService: AccessService,
    private readonly emailJobProducer: EmailJobProducer,
    private readonly googleAuthService: GoogleAuthService,
    @Inject(Services.REFRESH_TOKEN)
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(command: LoginWithGoogleCommand) {
    const { googleToken } = command
    const self = this

    return Effect.gen(function* (_) {
      const googlePayload = yield* _(
        self.googleAuthService.validateToken(googleToken),
      )

      const existingUser = yield* _(
        self.userRepository.getByEmail(googlePayload.email),
      )

      const user =
        existingUser ??
        (yield* _(
          Effect.map(
            User.create({
              avatar: googlePayload.avatar,
              email: googlePayload.email,
              fullName: googlePayload.fullName,
              id: crypto.randomUUID(),
              provider: "google",
              role: "user",
            }),
            (created) => {
              void Effect.runPromise(self.userRepository.save(created))
              void Effect.runPromise(
                self.emailJobProducer.enqueueNewUserEmailJob({
                  email: created.email,
                  fullName: created.fullName,
                  userId: created.id,
                }),
              )
              return created
            },
          ),
        ))

      const accessPayload: BaseToken = {
        role: user.role,
        userId: user.id,
      }

      const accessToken = yield* _(
        self.accessService.generateToken(accessPayload),
      )

      const refreshToken = yield* _(self.refreshTokenService.create(user.id))

      return {
        accessToken,
        refreshToken,
      }
    })
  }
}
