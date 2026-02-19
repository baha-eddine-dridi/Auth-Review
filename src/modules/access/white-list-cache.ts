/* eslint-disable @typescript-eslint/no-this-alias */
import { CACHE_MANAGER } from "@nestjs/cache-manager"
import { Inject, Injectable } from "@nestjs/common"
import type { Cache } from "cache-manager"
import { Effect } from "effect"

type WhiteListEffect = Effect.Effect<void, unknown, never>

@Injectable()
export class WhiteListCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  add(userId: string, token: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const getTokens = () => self.cache.get(key)
      const existingTokens = (yield* _(Effect.promise(getTokens))) as
        | ReadonlyArray<string>
        | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      if (!tokens.includes(token)) {
        tokens.push(token)

        const setTokens = () => self.cache.set(key, tokens)
        yield* _(Effect.promise(setTokens))
      }
    })
  }

  clear(userId: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)
      const clearTokens = () => self.cache.del(key)
      yield* _(Effect.promise(clearTokens))
    })
  }

  exists(
    userId: string,
    token: string,
  ): Effect.Effect<boolean, unknown, never> {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const getTokens = () => self.cache.get(key)
      const existingTokens = (yield* _(Effect.promise(getTokens))) as
        | ReadonlyArray<string>
        | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      return tokens.includes(token)
    })
  }

  remove(userId: string, token: string): WhiteListEffect {
    const self = this
    return Effect.gen(function* (_) {
      const key = self.getKey(userId)

      const getTokens = () => self.cache.get(key)
      const existingTokens = (yield* _(Effect.promise(getTokens))) as
        | ReadonlyArray<string>
        | undefined
      const tokens = existingTokens ? [...existingTokens] : []

      const filtered = tokens.filter((current) => current !== token)

      const setTokens = () => self.cache.set(key, filtered)
      yield* _(Effect.promise(setTokens))
    })
  }

  private getKey(userId: string): string {
    return `access__${userId}`
  }
}
