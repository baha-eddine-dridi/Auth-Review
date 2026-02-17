import * as dotenv from "dotenv"
import mongoose from "mongoose"
import * as path from "path"

import { seedUsers } from "./users"

const envFilePathURL = path.join(__dirname, "../../../.env")
dotenv.config({ path: envFilePathURL })

async function seed() {
  try {
    await mongoose.connect(
      process.env.ENV === "production"
        ? String(process.env.MONGODB_URL)
        : String(process.env.MONGODB_DEV_URL),
    )

    console.log("🌱 Started seeding content database")

    await seedUsers()

    console.log("🌱 seeding content database done")
  } catch (error) {
    console.log("An error has occurred:")
    console.log(error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seed()
