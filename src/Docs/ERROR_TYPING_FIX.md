# Error Typing Fix — Effect-TS Error Channel

**Files affected:**
- `src/modules/access/white-list-cache.ts`
- `src/modules/access/access.service.ts`
- `src/modules/refresh/refresh-token-cache.ts`
- `src/modules/user/infrastructure/user.repository.ts`
- `src/modules/email/email-job.producer.ts`

---

## Context

This project uses the [`effect`](https://effect.website/) library for typed functional programming in TypeScript.  
An `Effect<Success, Error, Requirements>` carries three type parameters.  
The **middle one (Error)** is the typed error channel — it must be explicit and precise.

---

## Problem 1 — `unknown` manually injected in `white-list-cache.ts`

### Root cause

Every cache operation used `Effect.promise(fn)`.  
`Effect.promise` has the signature:

```
Effect.promise<A>(fn: () => Promise<A>): Effect<A, never, never>
```

It **never** puts anything in the error channel (`never`). If the Promise rejects, it causes a **fiber defect** (crash), not a typed error.

Despite this, every method was manually annotated with `unknown` in the error slot:

```typescript
// BEFORE
type WhiteListEffect = Effect.Effect<void, unknown, never>
//                                         ^^^^^^^
//                                         manually written unknown
//                                         — wrong and misleading

add(userId: string, token: string): WhiteListEffect { ... }
clear(userId: string): WhiteListEffect { ... }
exists(userId: string, token: string): Effect.Effect<boolean, unknown, never> { ... }
remove(userId: string, token: string): WhiteListEffect { ... }
```

This had two consequences:
1. Cache failures were **silently swallowed** (defect, not error).
2. The `unknown` type **propagated** to every caller — any function that yielded from these methods inherited `unknown` in its own error channel.

### Fix

Replace `Effect.promise` with `Effect.tryPromise({ try, catch })`, which has the signature:

```
Effect.tryPromise<A, E>({ try: () => Promise<A>, catch: (err: unknown) => E }): Effect<A, E, never>
```

This **catches** the Promise rejection and **maps it into a typed error** immediately at the boundary.

A tagged domain error type `CacheError` was introduced:

```typescript
// AFTER — white-list-cache.ts
export type CacheError = {
  readonly _tag: "CacheError"
  readonly cause: unknown
}

const makeCacheError = (cause: unknown): CacheError => ({
  _tag: "CacheError",
  cause,
})

type WhiteListEffect = Effect.Effect<void, CacheError, never>
//                                         ^^^^^^^^^^
//                                         precise, composable

// Example — add():
yield* _(
  Effect.tryPromise({
    try: () => self.cache.get(key),
    catch: makeCacheError,        // ← rejection normalized here
  }),
)
```

---

## Problem 2 — `unknown` poisoned the error channel in `access.service.ts`

### Root cause — part A: inherited `unknown` from cache

Both `generateToken` and `verifyToken` yielded from `WhiteListCache` methods.  
Because those methods returned `Effect<_, unknown, _>`, TypeScript widened the whole generator's error union:

```
ConfigError | JwtSignError | unknown  →  unknown
```

Any union containing `unknown` collapses to `unknown`. All type information was lost.

### Root cause — part B: wrong pattern for JWT errors

`verifyToken` handled JWT verification failures using:

```typescript
// BEFORE
const verifyResult = yield* _(
  Effect.either(Effect.promise(verifyPromise)),
)

if (verifyResult._tag === "Left") {
  return yield* _(Effect.fail("invalid_token"))  // ← string, loses type
}
```

- `Effect.promise` defects on rejection — wrapping it in `Effect.either` does **not** convert a defect into a typed error; it only catches errors already in the error channel.
- The string `"invalid_token"` has type `string`, not a discriminated union member.

### Root cause — part C: string literals as errors

All errors were plain strings:

```typescript
Effect.fail("invalid_config")     // type: Effect<never, string, never>
Effect.fail("invalid_token")      // type: Effect<never, string, never>
```

Strings cannot be discriminated at compile time and widen to `string`, making exhaustive pattern matching impossible.

### Root cause — part D: no explicit return type annotations

Without return types on `generateToken` and `verifyToken`, TypeScript inferred whatever it could — and what it inferred was poisoned by all the above.

### Fix

**Typed tagged error objects** were introduced for every failure mode:

```typescript
// AFTER — access.service.ts
export type ConfigError       = { readonly _tag: "ConfigError" }
export type TokenFormatError  = { readonly _tag: "TokenFormatError" }
export type InvalidTokenError = { readonly _tag: "InvalidTokenError" }
export type JwtSignError      = { readonly _tag: "JwtSignError";   readonly cause: unknown }
export type JwtVerifyError    = { readonly _tag: "JwtVerifyError"; readonly cause: unknown }

export type GenerateTokenError = ConfigError | JwtSignError | CacheError
export type VerifyTokenError   = ConfigError | TokenFormatError | JwtVerifyError | InvalidTokenError | CacheError
```

JWT operations replaced `Effect.promise` + manual `Either` check with `Effect.tryPromise`:

```typescript
// BEFORE
const verifyResult = yield* _(Effect.either(Effect.promise(verifyPromise)))
if (verifyResult._tag === "Left") { return yield* _(Effect.fail("invalid_token")) }

// AFTER
const rawPayload = yield* _(
  Effect.tryPromise({
    try: () => self.jwtService.verifyAsync(token, { secret }),
    catch: makeJwtVerifyError,   // ← JwtVerifyError, typed immediately
  }),
)
```

Explicit return types were added to both methods:

```typescript
generateToken<T extends BaseToken>(payload: T)
  : Effect.Effect<AccessTokenResult, GenerateTokenError, never>

verifyToken<U extends BaseToken>(authorizationHeader: string)
  : Effect.Effect<U, VerifyTokenError, never>
```

---

## Problem 3 — `unknown` manually injected in `refresh-token-cache.ts`

Identical pattern to Problem 1. All three methods (`create`, `get`, `remove`) used `Effect.promise` while being annotated with `unknown`:

```typescript
// BEFORE
type RefreshTokenEffect = Effect.Effect<void, unknown, never>
get(token: string): Effect.Effect<null | RefreshTokenPayload, unknown, never>
```

Redis failures silently defected. The `unknown` propagated to any caller of these methods.

### Fix

Introduced `RefreshCacheError` and replaced all `Effect.promise` calls with `Effect.tryPromise`:

```typescript
// AFTER
export type RefreshCacheError = {
  readonly _tag: "RefreshCacheError"
  readonly cause: unknown
}

type RefreshTokenEffect = Effect.Effect<void, RefreshCacheError, never>
get(token: string): Effect.Effect<null | RefreshTokenPayload, RefreshCacheError, never>

yield* _(
  Effect.tryPromise({
    try: () => self.cache.set(key, payload, ttlSeconds),
    catch: makeRefreshCacheError,
  }),
)
```

---

## Problem 4 — `Effect.promise` with no return types in `user.repository.ts`

All three methods (`getByEmail`, `getById`, `save`) used `Effect.promise` for Mongoose queries. MongoDB errors caused fiber defects. No explicit return types meant callers had no visibility into what errors to expect.

```typescript
// BEFORE — no return type, MongoDB errors silently defect
getByEmail(email: string) {
  const existingUser = yield* _(Effect.promise(findOne))  // defects on error
  ...
}
```

### Fix

Introduced `DbError` and added explicit return types to all three methods. The `toDomain` method already yielded `ParseResult.ParseError` (from Effect Schema), so that is preserved and composed in the union:

```typescript
// AFTER
export type DbError = {
  readonly _tag: "DbError"
  readonly cause: unknown
}

getByEmail(email: string)
  : Effect.Effect<null | User, DbError | ParseResult.ParseError, never>

getById(userId: string)
  : Effect.Effect<null | User, DbError | ParseResult.ParseError, never>

save(user: User)
  : Effect.Effect<void, DbError, never>

// Inside each method:
yield* _(
  Effect.tryPromise({
    try: () => self.userModel.findOne(...).exec(),
    catch: makeDbError,
  }),
)
```

---

## Problem 5 — `Effect.promise` with no return type in `email-job.producer.ts`

`enqueueNewUserEmailJob` used `Effect.promise` for the BullMQ `queue.add` call. Queue failures silently defected and no return type was declared.

```typescript
// BEFORE
enqueueNewUserEmailJob(payload: NewUserEmailJob) {  // no return type
  yield* _(Effect.promise(addJob))                  // defects on error
}
```

### Fix

Introduced `QueueError` and added an explicit return type:

```typescript
// AFTER
export type QueueError = {
  readonly _tag: "QueueError"
  readonly cause: unknown
}

enqueueNewUserEmailJob(payload: NewUserEmailJob)
  : Effect.Effect<void, QueueError, never>

yield* _(
  Effect.tryPromise({
    try: () => self.queue.add("user_welcome_and_confirmation", payload),
    catch: makeQueueError,
  }),
)
```

---

## Summary Table

| # | Location | Before | After |
|---|----------|--------|-------|
| 1 | `white-list-cache.ts` — all methods | `Effect.promise` + manual `unknown` annotation | `Effect.tryPromise({ catch: makeCacheError })` + `CacheError` type |
| 2 | `access.service.ts` — `verifyToken` | `Effect.either(Effect.promise(...))` + `"invalid_token"` string | `Effect.tryPromise({ catch: makeJwtVerifyError })` + `JwtVerifyError` |
| 3 | `access.service.ts` — both methods | String literal errors (`"invalid_config"`, …) | Tagged object errors (`{ _tag: "ConfigError" }`, …) |
| 4 | `access.service.ts` — both methods | No return type → inferred as `unknown` | Explicit `Effect.Effect<R, E, never>` |
| 5 | `refresh-token-cache.ts` — all methods | `Effect.promise` + manual `unknown` annotation | `Effect.tryPromise({ catch: makeRefreshCacheError })` + `RefreshCacheError` type |
| 6 | `user.repository.ts` — `getByEmail`, `getById`, `save` | `Effect.promise` + no return types | `Effect.tryPromise({ catch: makeDbError })` + `DbError` + explicit return types |
| 7 | `email-job.producer.ts` — `enqueueNewUserEmailJob` | `Effect.promise` + no return type | `Effect.tryPromise({ catch: makeQueueError })` + `QueueError` + explicit return type |

---

## Why This Matters

| Property | Before | After |
|----------|--------|-------|
| Error channel type | `unknown` (opaque) | Precise tagged union per file |
| Exhaustive handling | ❌ Impossible | ✅ Compiler enforces all cases |
| Cache/DB/Queue failures | Silently crash the fiber | Surfaced as typed domain errors |
| Composability | `unknown` poisons any union | Clean unions compose correctly |
| `any` usage | Present (implicit via `unknown`) | None |

---

## New Error Types Introduced

| Type | File | Represents |
|------|------|------------|
| `CacheError` | `white-list-cache.ts` | Redis access-token cache failures |
| `RefreshCacheError` | `refresh-token-cache.ts` | Redis refresh-token cache failures |
| `DbError` | `user.repository.ts` | MongoDB query/write failures |
| `QueueError` | `email-job.producer.ts` | BullMQ job enqueue failures |
| `ConfigError` | `access.service.ts` | Missing environment variables |
| `TokenFormatError` | `access.service.ts` | Malformed `Authorization` header |
| `InvalidTokenError` | `access.service.ts` | Token not in whitelist |
| `JwtSignError` | `access.service.ts` | JWT sign failures |
| `JwtVerifyError` | `access.service.ts` | JWT verify failures |
