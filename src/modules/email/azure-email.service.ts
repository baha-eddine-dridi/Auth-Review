import { EmailClient } from "@azure/communication-email"
import { Injectable } from "@nestjs/common"

type NewUserEmailPayload = {
  email: string
  fullName: string
}

@Injectable()
export class AzureEmailService {
  private readonly client: EmailClient
  private readonly sender: string

  constructor() {
    const connectionString = process.env.AZURE_COMMUNICATION_CONNECTION_STRING
    const sender = process.env.AZURE_EMAIL_SENDER

    this.client = new EmailClient(connectionString as string)
    this.sender = sender as string
  }

  async sendConfirmationEmail(payload: NewUserEmailPayload): Promise<void> {
    await this.client.beginSend({
      content: {
        plainText: `Hello ${payload.fullName}, please confirm your email address.`,
        subject: "Confirm your email",
      },
      recipients: {
        to: [{ address: payload.email }],
      },
      senderAddress: this.sender,
    })
  }

  async sendWelcomeEmail(payload: NewUserEmailPayload): Promise<void> {
    await this.client.beginSend({
      content: {
        plainText: `Welcome ${payload.fullName}`,
        subject: "Welcome",
      },
      recipients: {
        to: [{ address: payload.email }],
      },
      senderAddress: this.sender,
    })
  }
}
