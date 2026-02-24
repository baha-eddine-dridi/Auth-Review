/* eslint-disable @typescript-eslint/no-this-alias */
import { Injectable } from "@nestjs/common"
import { Queue } from "bullmq"
import { Effect } from "effect"

export type QueueError = {
  readonly _tag: "QueueError"
  readonly cause: unknown
}

const makeQueueError = (cause: unknown): QueueError => ({
  _tag: "QueueError",
  cause,
})

type NewUserEmailJob = {
  email: string
  fullName: string
  userId: string
}

@Injectable()
export class EmailJobProducer {
  private readonly queue: Queue<NewUserEmailJob>

  constructor() {
    const connection = { url: process.env.REDIS_URL as string }

    this.queue = new Queue<NewUserEmailJob>("email", { connection })
  }

  enqueueNewUserEmailJob(
    payload: NewUserEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          try: () => self.queue.add("user_welcome_and_confirmation", payload),
          catch: makeQueueError,
        }),
      )
    })
  }
}
