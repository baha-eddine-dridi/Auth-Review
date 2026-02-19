/* eslint-disable @typescript-eslint/no-this-alias */
import { Injectable } from "@nestjs/common"
import { Queue } from "bullmq"
import { Effect } from "effect"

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

  enqueueNewUserEmailJob(payload: NewUserEmailJob) {
    const self = this

    return Effect.gen(function* (_) {
      const addJob = () =>
        self.queue.add("user_welcome_and_confirmation", payload)

      yield* _(Effect.promise(addJob))
    })
  }
}
