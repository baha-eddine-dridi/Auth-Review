/* eslint-disable @typescript-eslint/no-this-alias */
import { Injectable } from "@nestjs/common"
import { Effect } from "effect"
import { OAuth2Client } from "google-auth-library"

export type GoogleTokenPayload = {
  avatar: string
  email: string
  fullName: string
  sub: string
}

@Injectable()
export class GoogleAuthService {
  private readonly client: OAuth2Client

  constructor() {
    const clientId = process.env.GOOGLE_CLIENT_ID
    this.client = new OAuth2Client(clientId)
  }

  validateToken(token: string) {
    const self = this

    return Effect.gen(function* (_) {
      const verify = () =>
        self.client.verifyIdToken({
          audience: process.env.GOOGLE_CLIENT_ID,
          idToken: token,
        })

      const ticket = (yield* _(
        Effect.tryPromise({
          catch: () => "token_validation_failed" as const,
          try: verify,
        }),
      )) as import("google-auth-library").LoginTicket

      const payload = ticket.getPayload()

      if (!payload) {
        return yield* _(Effect.fail("invalid_token_payload"))
      }

      const email = payload.email
      const fullName = payload.name
      const avatar = payload.picture
      const sub = payload.sub

      if (!email || !fullName || !avatar || !sub) {
        return yield* _(Effect.fail("invalid_token_payload"))
      }

      const result: GoogleTokenPayload = {
        avatar,
        email,
        fullName,
        sub,
      }

      return result
    })
  }
}
