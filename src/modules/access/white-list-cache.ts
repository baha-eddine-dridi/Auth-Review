/* eslint-disable @typescript-eslint/no-this-alias */
import { CACHE_MANAGER } from "@nestjs/cache-manager"
import { Inject, Injectable } from "@nestjs/common"
import type { Cache } from "cache-manager"
import { Effect } from "effect"

export type CacheError = {
  readonly _tag: "CacheError"
  readonly cause: unknown
}

const makeCacheError = (cause: unknown): CacheError => ({
  _tag: "CacheError",
  cause,
})

type WhiteListEffect = Effect.Effect<void, CacheError, never>

@Injectable()
export class WhiteListCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  add(userId: string, token: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const existingTokens = (yield* _(
        Effect.tryPromise({
          try: () => self.cache.get(key),
          catch: makeCacheError,
        }),
      )) as ReadonlyArray<string> | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      if (!tokens.includes(token)) {
        tokens.push(token)

        yield* _(
          Effect.tryPromise({
            try: () => self.cache.set(key, tokens),
            catch: makeCacheError,
          }),
        )
      }
    })
  }

  clear(userId: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)
      yield* _(
        Effect.tryPromise({
          try: () => self.cache.del(key),
          catch: makeCacheError,
        }),
      )
    })
  }

  exists(
    userId: string,
    token: string,
  ): Effect.Effect<boolean, CacheError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const existingTokens = (yield* _(
        Effect.tryPromise({
          try: () => self.cache.get(key),
          catch: makeCacheError,
        }),
      )) as ReadonlyArray<string> | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      return tokens.includes(token)
    })
  }

  remove(userId: string, token: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const existingTokens = (yield* _(
        Effect.tryPromise({
          try: () => self.cache.get(key),
          catch: makeCacheError,
        }),
      )) as ReadonlyArray<string> | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      const filtered = tokens.filter((current) => current !== token)

      yield* _(
        Effect.tryPromise({
          try: () => self.cache.set(key, filtered),
          catch: makeCacheError,
        }),
      )
    })
  }

  private getKey(userId: string): string {
    return `access__${userId}`
  }
}
