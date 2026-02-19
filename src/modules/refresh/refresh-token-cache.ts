/* eslint-disable @typescript-eslint/no-this-alias */
import { CACHE_MANAGER } from "@nestjs/cache-manager"
import { Inject, Injectable } from "@nestjs/common"
import type { Cache } from "cache-manager"
import { Effect } from "effect"

type RefreshTokenEffect = Effect.Effect<void, unknown, never>

type RefreshTokenPayload = {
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

      const setValue = () => self.cache.set(key, payload, ttlSeconds)
      yield* _(Effect.promise(setValue))
    })
  }

  get(
    token: string,
  ): Effect.Effect<null | RefreshTokenPayload, unknown, never> {
    const self = this

    return Effect.gen(function* (_) {
      const key = self.getKey(token)

      const getValue = () =>
        self.cache.get<RefreshTokenPayload | undefined>(key)
      const stored = (yield* _(Effect.promise(getValue))) as
        | RefreshTokenPayload
        | undefined

      if (!stored) return null

      if (stored.expiresAt <= Date.now()) {
        const expireNow = () => self.cache.del(key)
        yield* _(Effect.promise(expireNow))
        return null
      }

      return stored
    })
  }

  remove(token: string): RefreshTokenEffect {
    const self = this

    return Effect.gen(function* (_) {
      const key = self.getKey(token)

      const expireNow = () => self.cache.del(key)
      yield* _(Effect.promise(expireNow))
    })
  }

  private getKey(token: string): string {
    return `refresh__${token}`
  }
}
