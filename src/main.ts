import { ValidationPipe } from "@nestjs/common"
import { NestFactory } from "@nestjs/core"
import {
  FastifyAdapter,
  NestFastifyApplication,
} from "@nestjs/platform-fastify"

import { validationPipeOptions } from "./common/validation-pipe-options"
import { AppModule } from "./modules/app.module"

async function bootstrap() {
  const fastifyAdapter = new FastifyAdapter()
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    fastifyAdapter,
  )

  app.useGlobalPipes(new ValidationPipe(validationPipeOptions))

  app.enableCors({
    credentials: true,
    origin: process.env.CLIENT_URL,
  })

  await app.listen(process.env.PORT as string, "0.0.0.0")
  app.enableShutdownHooks()
}

bootstrap()
