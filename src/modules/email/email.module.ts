import { BullModule } from "@nestjs/bullmq"
import { Module } from "@nestjs/common"

import { AzureEmailService } from "./azure-email.service"
import { EmailJobProducer } from "./email-job.producer"
import { EmailJobProcessor } from "./email-job.processor"

@Module({
  imports: [
    BullModule.registerQueue({
      name: "email",
      connection: { url: process.env.REDIS_URL as string },
    }),
  ],
  exports: [AzureEmailService, EmailJobProducer],
  providers: [AzureEmailService, EmailJobProducer, EmailJobProcessor],
})
export class EmailModule {}
