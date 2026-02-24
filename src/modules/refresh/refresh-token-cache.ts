/* eslint-disable @typescript-eslint/no-this-alias */
import { CACHE_MANAGER } from "@nestjs/cache-manager"
import { Inject, Injectable } from "@nestjs/common"
import type { Cache } from "cache-manager"
import { Effect } from "effect"

export type RefreshCacheError = {
  readonly _tag: "RefreshCacheError"
  readonly cause: unknown
}

const makeRefreshCacheError = (cause: unknown): RefreshCacheError => ({
  _tag: "RefreshCacheError",
  cause,
})

type RefreshTokenEffect = Effect.Effect<void, RefreshCacheError, never>

export type RefreshTokenPayload = {
  expiresAt: number
  owner: string
}

@Injectable()
export class RefreshTokenCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  create(token: string, owner: string, expiresIn: Date): RefreshTokenEffect {
    const self = this

    return Effect.gen(function* (_) {
      const key = self.getKey(token)

      const payload: RefreshTokenPayload = {
        expiresAt: expiresIn.getTime(),
        owner,
      }

      const ttlSeconds = Math.max(
        1,
        Math.floor((expiresIn.getTime() - Date.now()) / 1000),
      )

      yield* _(
        Effect.tryPromise({
          try: () => self.cache.set(key, payload, ttlSeconds),
          catch: makeRefreshCacheError,
        }),
      )
    })
  }

  get(
    token: string,
  ): Effect.Effect<null | RefreshTokenPayload, RefreshCacheError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const key = self.getKey(token)

      const stored = yield* _(
        Effect.tryPromise({
          try: () => self.cache.get<RefreshTokenPayload | undefined>(key),
          catch: makeRefreshCacheError,
        }),
      )

      if (!stored) return null

      if (stored.expiresAt <= Date.now()) {
        yield* _(
          Effect.tryPromise({
            try: () => self.cache.del(key),
            catch: makeRefreshCacheError,
          }),
        )
        return null
      }

      return stored
    })
  }

  remove(token: string): RefreshTokenEffect {
    const self = this

    return Effect.gen(function* (_) {
      const key = self.getKey(token)

      yield* _(
        Effect.tryPromise({
          try: () => self.cache.del(key),
          catch: makeRefreshCacheError,
        }),
      )
    })
  }

  private getKey(token: string): string {
    return `refresh__${token}`
  }
}
