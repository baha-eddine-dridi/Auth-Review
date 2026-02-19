import { Module } from "@nestjs/common"

import { AzureEmailService } from "./azure-email.service"
import { EmailJobProducer } from "./email-job.producer"

@Module({
  exports: [AzureEmailService, EmailJobProducer],
  providers: [AzureEmailService, EmailJobProducer],
})
export class EmailModule {}
