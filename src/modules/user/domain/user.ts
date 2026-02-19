import { Effect, ParseResult, Schema } from "effect"

export type UserCreateInput = {
  avatar: string
  createdAt?: Date
  deletedAt?: Date
  email: string
  fullName: string
  id: string
  provider: UserProvider
  role: string
  status?: UserStatus
  updatedAt?: Date
}

export type UserFactoryResult = Effect.Effect<
  User,
  ParseResult.ParseError,
  never
>

export type UserProps = {
  avatar: string
  createdAt: Date
  deletedAt?: Date
  email: string
  fullName: string
  id: string
  provider: UserProvider
  role: string
  status: UserStatus
  updatedAt: Date
}

export type UserProvider = "google"

export type UserStatus = "active" | "suspended"

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const UserCreateSchema = Schema.Struct({
  avatar: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  deletedAt: Schema.optional(Schema.DateFromSelf),
  email: Schema.NonEmptyString.pipe(Schema.pattern(emailRegex)),
  fullName: Schema.NonEmptyString,
  id: Schema.NonEmptyString,
  provider: Schema.Literal("google"),
  role: Schema.NonEmptyString,
  status: Schema.optional(Schema.Literal("active", "suspended")),
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class User {
  get avatar(): string {
    return this.props.avatar
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get deletedAt(): Date | undefined {
    return this.props.deletedAt
  }

  get email(): string {
    return this.props.email
  }

  get fullName(): string {
    return this.props.fullName
  }

  get id(): string {
    return this.props.id
  }

  get provider(): UserProvider {
    return this.props.provider
  }

  get role(): string {
    return this.props.role
  }

  get status(): UserStatus {
    return this.props.status
  }

  get updatedAt(): Date {
    return this.props.updatedAt
  }

  private constructor(private readonly props: UserProps) {}

  static create(input: UserCreateInput): UserFactoryResult {
    const decode = Schema.decode(UserCreateSchema, { errors: "all" })

    const effect = decode(input)

    return Effect.map(effect, (validated) => {
      const now = new Date()

      const createdAt = validated.createdAt ?? now
      const updatedAt = validated.updatedAt ?? now
      const status = validated.status ?? "active"

      return new User({
        avatar: validated.avatar.trim(),
        createdAt,
        deletedAt: validated.deletedAt,
        email: validated.email.trim().toLowerCase(),
        fullName: validated.fullName.trim(),
        id: validated.id.trim(),
        provider: validated.provider,
        role: validated.role.trim(),
        status,
        updatedAt,
      })
    })
  }

  activate(): User {
    if (this.props.status === "active") return this

    return new User({
      ...this.props,
      status: "active",
      updatedAt: new Date(),
    })
  }

  isActive(): boolean {
    return this.props.status === "active"
  }

  isSuspended(): boolean {
    return this.props.status === "suspended"
  }

  markDeleted(date: Date = new Date()): User {
    return new User({
      ...this.props,
      deletedAt: date,
      status: "suspended",
      updatedAt: date,
    })
  }

  suspend(): User {
    if (this.props.status === "suspended") return this

    return new User({
      ...this.props,
      status: "suspended",
      updatedAt: new Date(),
    })
  }

  withUpdatedProfile(input: { avatar?: string; fullName?: string }): User {
    return new User({
      ...this.props,
      avatar: input.avatar ? input.avatar.trim() : this.props.avatar,
      fullName: input.fullName ? input.fullName.trim() : this.props.fullName,
      updatedAt: new Date(),
    })
  }
}
