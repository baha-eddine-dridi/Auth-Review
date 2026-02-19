declare namespace NodeJS {
  export interface OnQueueEventEnv {
    BASE_URL: string
    ENV: "development" | "production" | "test"
    JWT_ACCESS_EXPIRATION_MINUTES: number
    JWT_REFRESH_EXPIRATION_DAYS: number
    JWT_SECRET: string
    MONGODB_HOST: string
    MONGODB_PASS: string
    MONGODB_PORT: number
    MONGODB_URL: string
    MONGODB_USER: string
    PORT: number
    REDIS_HOST: string
    REDIS_PORT: number
    REDIS_URL: string
  }
}
