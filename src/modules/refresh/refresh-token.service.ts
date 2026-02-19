/* eslint-disable @typescript-eslint/no-this-alias */
import crypto from "node:crypto"

import { Injectable } from "@nestjs/common"
import { Effect } from "effect"

import { RefreshTokenCache } from "./refresh-token-cache"

export type RefreshToken = {
  expiresIn: Date
  owner: string
  token: string
}

@Injectable()
export class RefreshTokenService {
  constructor(private readonly refreshTokenCache: RefreshTokenCache) {}

  create(userId: string) {
    const self = this

    return Effect.gen(function* (_) {
      const rawDays = process.env.JWT_REFRESH_EXPIRATION_DAYS
      const days = Number(rawDays)

      if (!Number.isFinite(days)) {
        return yield* _(Effect.fail("invalid_config"))
      }

      const token = crypto.randomUUID()
      const expiresIn = new Date(Date.now() + days * 24 * 60 * 60 * 1000)

      yield* _(self.refreshTokenCache.create(token, userId, expiresIn))

      return {
        expiresIn,
        owner: userId,
        token,
      } as RefreshToken
    })
  }
}
