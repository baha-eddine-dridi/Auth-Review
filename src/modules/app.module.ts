import KeyvRedis from "@keyv/redis"
import { CacheModule } from "@nestjs/cache-manager"
import { Module } from "@nestjs/common"
import { ConfigModule } from "@nestjs/config"
import { APP_FILTER } from "@nestjs/core"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"

import { AllExceptionFilter } from "../common/all-exceptions.filter"
import { LoginModule } from "./auth/login/login.module"

const config = ConfigModule.forRoot()

const connectionString = process.env.MONGODB_URL as string
const mongodb = MongooseModule.forRoot(connectionString)

const cqrs = CqrsModule.forRoot()

const keyvRedis = new KeyvRedis(process.env.REDIS_URL)
const cache = CacheModule.registerAsync({
  isGlobal: true,
  useFactory: async () => ({
    stores: [keyvRedis],
  }),
})

@Module({
  controllers: [],
  imports: [config, mongodb, cqrs, cache, LoginModule],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionFilter,
    },
  ],
})
export class AppModule {}
