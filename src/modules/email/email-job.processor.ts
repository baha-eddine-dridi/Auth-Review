import { Processor, WorkerHost } from "@nestjs/bullmq"
import { Logger } from "@nestjs/common"
import { Job } from "bullmq"

import { AzureEmailService } from "./azure-email.service"

type NewUserEmailJob = {
  email: string
  fullName: string
  userId: string
}

@Processor("email")
export class EmailJobProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailJobProcessor.name)

  constructor(private readonly azureEmailService: AzureEmailService) {
    super()
  }

  async process(job: Job<NewUserEmailJob>): Promise<void> {
    if (job.name === "user_welcome_and_confirmation") {
      this.logger.log(
        `Processing email job for user: ${job.data.email}`,
      )

      await this.azureEmailService.sendWelcomeEmail({
        email: job.data.email,
        fullName: job.data.fullName,
      })

      await this.azureEmailService.sendConfirmationEmail({
        email: job.data.email,
        fullName: job.data.fullName,
      })

      this.logger.log(`Emails sent successfully to: ${job.data.email}`)
    }
  }
}
