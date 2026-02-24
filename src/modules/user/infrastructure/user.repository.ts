/* eslint-disable @typescript-eslint/no-this-alias */
import { Injectable } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Effect, ParseResult } from "effect"
import { Model } from "mongoose"

import { User as UserDocument } from "../../../../database/mongodb/models/user"
import { formatPersistence } from "../../../utils/format-persistence"
import {
  User,
  UserFactoryResult,
  UserProvider,
  UserStatus,
} from "../domain/user"

export type DbError = {
  readonly _tag: "DbError"
  readonly cause: unknown
}

const makeDbError = (cause: unknown): DbError => ({
  _tag: "DbError",
  cause,
})

type UserModelType = Model<UserDocument>

@Injectable()
export class UserRepository {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: UserModelType,
  ) {}

  getByEmail(
    email: string,
  ): Effect.Effect<null | User, DbError | ParseResult.ParseError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const existingUser = yield* _(
        Effect.tryPromise({
          try: () =>
            self.userModel
              .findOne({
                deletedAt: { $exists: false },
                email,
              })
              .exec(),
          catch: makeDbError,
        }),
      )

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })
  }

  getById(
    userId: string,
  ): Effect.Effect<null | User, DbError | ParseResult.ParseError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const existingUser = yield* _(
        Effect.tryPromise({
          try: () =>
            self.userModel
              .findOne({
                userId,
                deletedAt: { $exists: false },
              })
              .exec(),
          catch: makeDbError,
        }),
      )

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })
  }

  save(user: User): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const persistence = self.toPersistence(user)

      yield* _(
        Effect.tryPromise({
          try: () =>
            self.userModel
              .findOneAndUpdate(
                { userId: user.id },
                formatPersistence(persistence),
                { new: true, upsert: true },
              )
              .exec(),
          catch: makeDbError,
        }),
      )
    })
  }

  private toDomain(doc: UserDocument): UserFactoryResult {
    return User.create({
      avatar: doc.avatar,
      createdAt: doc.createdAt,
      deletedAt: doc.deletedAt,
      email: doc.email,
      fullName: doc.fullName,
      id: doc.userId,
      provider: doc.provider as UserProvider,
      role: doc.role,
      status: doc.status as UserStatus,
      updatedAt: doc.updatedAt,
    })
  }

  private toPersistence(user: User) {
    return {
      userId: user.id,
      avatar: user.avatar,
      createdAt: user.createdAt,
      deletedAt: user.deletedAt,
      email: user.email,
      fullName: user.fullName,
      provider: user.provider,
      role: user.role,
      status: user.status,
      updatedAt: user.updatedAt,
    }
  }
}
