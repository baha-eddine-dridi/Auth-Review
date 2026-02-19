/* eslint-disable @typescript-eslint/no-this-alias */
import { Inject, Injectable } from "@nestjs/common"
import { JwtService } from "@nestjs/jwt"
import { Effect } from "effect"
import { Services } from "src/utils/constants"

import { WhiteListCache } from "./white-list-cache"

export type AccessTokenErrorCode =
  | "invalid_config"
  | "invalid_token_format"
  | "invalid_token"

export type AccessTokenResult = {
  expiresIn: number
  token: string
}

export interface BaseToken {
  [key: string]: unknown
  role: string
  userId: string
}

@Injectable()
export class AccessService {
  constructor(
    @Inject(Services.WHITE_LIST_CACHE)
    private readonly whiteListCache: WhiteListCache,
    @Inject(Services.ACCESS_TOKEN)
    private readonly jwtService: JwtService,
  ) {}

  generateToken<T extends BaseToken>(payload: T) {
    const self = this

    return Effect.gen(function* (_) {
      const secret = process.env.JWT_SECRET
      const expiresMinutesEnv = process.env.JWT_ACCESS_EXPIRATION_MINUTES
      const expiresMinutes = Number(expiresMinutesEnv)

      if (!secret || !Number.isFinite(expiresMinutes))
        return yield* _(Effect.fail("invalid_config"))

      const signPromise = () =>
        self.jwtService.signAsync(payload as Record<string, unknown>, {
          expiresIn: expiresMinutes * 60,
          secret,
        })

      const token = yield* _(Effect.promise(signPromise))

      const expiresIn = Date.now() + expiresMinutes * 60 * 1000

      yield* _(self.whiteListCache.add(payload.userId, token))

      return { expiresIn, token }
    })
  }

  verifyToken<U extends BaseToken>(authorizationHeader: string) {
    const self = this

    return Effect.gen(function* (_) {
      const parts = authorizationHeader.split(" ")

      if (parts.length !== 2) {
        return yield* _(Effect.fail("invalid_token_format"))
      }

      const [, token] = parts
      const secret = process.env.JWT_SECRET

      if (!secret) return yield* _(Effect.fail("invalid_config"))

      const verifyPromise = () => self.jwtService.verifyAsync(token, { secret })

      const verifyResult = yield* _(
        Effect.either(Effect.promise(verifyPromise)),
      )

      if (verifyResult._tag === "Left") {
        return yield* _(Effect.fail("invalid_token"))
      }

      const payload = verifyResult.right as U

      const isWhiteListed = yield* _(
        self.whiteListCache.exists(payload.userId, token),
      )

      if (!isWhiteListed) {
        return yield* _(Effect.fail("invalid_token"))
      }

      return payload
    })
  }
}
