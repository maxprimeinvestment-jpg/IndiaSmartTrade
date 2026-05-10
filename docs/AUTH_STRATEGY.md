# Auth Strategy

## Token model

| Token         | Purpose                                | Lifetime | Storage (server)               | Storage (client)         |
| ------------- | -------------------------------------- | -------- | ------------------------------ | ------------------------ |
| Access JWT    | Stateless authorization for REST + WS  | 15 min   | Not stored (stateless)         | In-memory (Zustand)      |
| Refresh JWT   | Issue new access tokens                | 30 days  | `sessions.refreshTokenHash`    | `httpOnly` cookie OR localStorage (decided per app) |

The access token is signed with `JWT_ACCESS_SECRET` and includes:

```json
{
  "sub": "<userId>",
  "role": "USER" | "ADMIN" | "SUPER_ADMIN",
  "sessionId": "<sessionId>",
  "iat": …, "exp": …
}
```

`sessionId` lets us invalidate a single session (logout from one device) without rotating the global secret.

## Refresh flow

1. Login / signup issues both tokens; backend inserts a `sessions` row with the bcrypt hash of the refresh token, plus `userAgent`, `ip`, `expiresAt`.
2. Client uses access token for requests. When it expires (401 with `code: TOKEN_EXPIRED`), client calls `POST /auth/refresh` with the refresh token.
3. Backend looks up the session by `sessionId` claim, compares `bcrypt.compare(refreshToken, hash)`, rotates: issues a new pair, updates the session row's `refreshTokenHash` and `lastUsedAt`, sliding the expiry.
4. If the hash compare fails or the session is revoked → invalidate all sessions for that user (refresh token theft heuristic) and force re-login.

## Logout

`POST /auth/logout` deletes the session row. The access token is left to expire naturally (acceptable given 15-min lifetime).

## RBAC

Roles enum: `USER`, `ADMIN`, `SUPER_ADMIN`.

Guards composed in NestJS:

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
```

`SUPER_ADMIN` is required for: creating other admins, deleting bank accounts, irreversible wallet adjustments above a threshold (configurable).

## WebSocket auth

Socket.IO auth handshake reuses the access token (`socket.handshake.auth.token`). The gateway calls the same `JwtService.verify` and rejects with reason `unauthorized` on failure. Token expiration mid-connection: gateway listens for `TOKEN_EXPIRED` events from the next API call the client makes; clients are expected to reconnect after refresh.

## Password policy

- Hash with `bcrypt` cost 12.
- Minimum 8 chars, one number, one letter; enforced server-side via DTO validator.
- Forgot-password is OTP-based on the user's phone (mobile-first product) — concrete OTP provider chosen in Agent 4.

## Rate limits

`@nestjs/throttler` global guard with stricter limits on auth routes:

| Route               | Limit                  |
| ------------------- | ---------------------- |
| `/auth/login`       | 5 / min / IP           |
| `/auth/signup`      | 3 / min / IP           |
| `/auth/refresh`     | 30 / min / IP          |
| Other write routes  | 60 / min / user        |
| Read routes         | 300 / min / user       |

## Security notes

- Refresh tokens are never returned in URL or logged.
- Sessions table tracks IP and user-agent for the user's "active devices" page.
- Admins authenticate against the same `users` table (role-gated); there is no separate admin auth.
- All admin write actions insert an `admin_logs` row inside the same transaction as the change — see `DATABASE_SCHEMA.md`.
