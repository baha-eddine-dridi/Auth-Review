/* eslint-disable @typescript-eslint/no-this-alias */
import { Injectable } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Effect, ParseResult } from "effect"
import { Model, Types } from "mongoose"

import { User as UserDocument } from "../../../../database/mongodb/models/user"
import { formatPersistence } from "../../../utils/format-persistence"
import {
  User,
  UserFactoryResult,
  UserProvider,
  UserStatus,
} from "../domain/user"

type UserModelType = Model<UserDocument>

@Injectable()
export class UserRepository {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: UserModelType,
  ) {}

  getByEmail(email: string) {
    const self = this

    const effect = Effect.gen(function* (_) {
      const findOne = () =>
        self.userModel
          .findOne({
            deletedAt: { $exists: false },
            email,
          })
          .exec()

      const existingUser = yield* _(Effect.promise(findOne))

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })

    return effect
  }

  getById(userId: string) {
    const self = this

    const effect = Effect.gen(function* (_) {
      const findOne = () =>
        self.userModel
          .findOne({
            _id: new Types.ObjectId(userId),
            deletedAt: { $exists: false },
          })
          .exec()

      const existingUser = yield* _(Effect.promise(findOne))

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })

    return effect
  }

  save(user: User) {
    const self = this

    const effect = Effect.gen(function* (_) {
      const persistence = self.toPersistence(user)

      const savePromise = () =>
        self.userModel
          .findOneAndUpdate(
            { _id: new Types.ObjectId(user.id) },
            formatPersistence(persistence),
            { new: true, upsert: true },
          )
          .exec()

      yield* _(Effect.promise(savePromise))
    })

    return effect
  }

  private toDomain(doc: UserDocument): UserFactoryResult {
    return User.create({
      avatar: doc.avatar,
      createdAt: doc.createdAt,
      deletedAt: doc.deletedAt,
      email: doc.email,
      fullName: doc.fullName,
      id: doc._id.toHexString(),
      provider: doc.provider as UserProvider,
      role: doc.role,
      status: doc.status as UserStatus,
      updatedAt: doc.updatedAt,
    })
  }

  private toPersistence(user: User) {
    return {
      _id: new Types.ObjectId(user.id),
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
