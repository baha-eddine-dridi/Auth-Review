import { Module } from "@nestjs/common"
import { ConfigModule } from "@nestjs/config"
import { APP_FILTER } from "@nestjs/core"
import { MongooseModule } from "@nestjs/mongoose"

import { AllExceptionFilter } from "../common/all-exceptions.filter"

const config = ConfigModule.forRoot()

const connectionString = process.env.MONGODB_URL as string
const mongodb = MongooseModule.forRoot(connectionString)

@Module({
  controllers: [],
  imports: [config, mongodb],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionFilter,
    },
  ],
})
export class AppModule {}
