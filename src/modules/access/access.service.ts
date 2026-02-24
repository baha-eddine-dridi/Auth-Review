/* eslint-disable @typescript-eslint/no-this-alias */
import { Inject, Injectable } from "@nestjs/common"
import { JwtService } from "@nestjs/jwt"
import { Effect } from "effect"
import { Services } from "src/utils/constants"

import { CacheError, WhiteListCache } from "./white-list-cache"

export type ConfigError = { readonly _tag: "ConfigError" }
export type TokenFormatError = { readonly _tag: "TokenFormatError" }
export type InvalidTokenError = { readonly _tag: "InvalidTokenError" }
export type JwtSignError = { readonly _tag: "JwtSignError"; readonly cause: unknown }
export type JwtVerifyError = { readonly _tag: "JwtVerifyError"; readonly cause: unknown }

const configError: ConfigError = { _tag: "ConfigError" }
const tokenFormatError: TokenFormatError = { _tag: "TokenFormatError" }
const invalidTokenError: InvalidTokenError = { _tag: "InvalidTokenError" }
const makeJwtSignError = (cause: unknown): JwtSignError => ({ _tag: "JwtSignError", cause })
const makeJwtVerifyError = (cause: unknown): JwtVerifyError => ({ _tag: "JwtVerifyError", cause })

export type GenerateTokenError = ConfigError | JwtSignError | CacheError
export type VerifyTokenError = ConfigError | TokenFormatError | JwtVerifyError | InvalidTokenError | CacheError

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

  generateToken<T extends BaseToken>(
    payload: T,
  ): Effect.Effect<AccessTokenResult, GenerateTokenError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const secret = process.env.JWT_SECRET
      const expiresMinutesEnv = process.env.JWT_ACCESS_EXPIRATION_MINUTES
      const expiresMinutes = Number(expiresMinutesEnv)

      if (!secret || !Number.isFinite(expiresMinutes))
        return yield* _(Effect.fail(configError))

      const token = yield* _(
        Effect.tryPromise({
          try: () =>
            self.jwtService.signAsync(payload as Record<string, unknown>, {
              expiresIn: expiresMinutes * 60,
              secret,
            }),
          catch: makeJwtSignError,
        }),
      )

      const expiresIn = Date.now() + expiresMinutes * 60 * 1000

      yield* _(self.whiteListCache.add(payload.userId, token))

      return { expiresIn, token }
    })
  }

  verifyToken<U extends BaseToken>(
    authorizationHeader: string,
  ): Effect.Effect<U, VerifyTokenError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const parts = authorizationHeader.split(" ")

      if (parts.length !== 2) {
        return yield* _(Effect.fail(tokenFormatError))
      }

      const [, token] = parts
      const secret = process.env.JWT_SECRET

      if (!secret) return yield* _(Effect.fail(configError))

      const rawPayload = yield* _(
        Effect.tryPromise({
          try: () => self.jwtService.verifyAsync(token, { secret }),
          catch: makeJwtVerifyError,
        }),
      )

      const payload = rawPayload as unknown as U

      const isWhiteListed = yield* _(
        self.whiteListCache.exists(payload.userId, token),
      )

      if (!isWhiteListed) {
        return yield* _(Effect.fail(invalidTokenError))
      }

      return payload
    }) as Effect.Effect<U, VerifyTokenError, never>
  }
}
