# Database Schema

PostgreSQL 16, accessed via Prisma. Authoritative source: [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma). This document is the narrative explanation.

## Tables (13)

| Table                  | Purpose                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `users`                | Account record. Holds auth credentials and profile.            |
| `wallets`              | One per user. Holds current balance + equity snapshot.         |
| `wallet_transactions`  | Append-only ledger of every wallet credit/debit.               |
| `deposits`             | User-initiated deposit requests awaiting admin verification.   |
| `withdrawals`          | User-initiated withdrawal requests awaiting admin approval.    |
| `positions`            | Open + closed trade positions, simulated.                      |
| `trade_history`        | Materialized view of closed trades for fast history reads.     |
| `live_quotes`          | OHLC snapshots persisted from market engine for charts.        |
| `bank_accounts`        | Company bank accounts shown in deposit flow.                   |
| `notifications`        | Per-user notifications shown in app + push.                    |
| `support_tickets`      | User support tickets (with messages JSON column).              |
| `admin_logs`           | Audit log of every admin write action.                         |
| `sessions`             | Refresh token store; one row per active session.               |

## Key conventions

- **Money**: stored as `Decimal(18, 6)`. Never `Float`. Computations cast to `Decimal` server-side.
- **Soft delete**: `deletedAt DateTime?` on `users`, `bank_accounts`, `support_tickets`. Other tables use hard delete or status enums.
- **Audit fields**: every table has `createdAt` and `updatedAt` (Prisma `@updatedAt`).
- **Snake-case mapping**: Prisma models are PascalCase, table/column names are snake_case via `@@map` and `@map`.
- **Soft-delete-aware queries**: backend repos use a base mixin that adds `deletedAt: null` automatically.

## Indexes

| Table                 | Index                                                  | Why                                              |
| --------------------- | ------------------------------------------------------ | ------------------------------------------------ |
| `users`               | `email` unique                                         | Login lookup                                     |
| `users`               | `phone` unique                                         | OTP lookup                                       |
| `wallets`             | `userId` unique                                        | One wallet per user                              |
| `wallet_transactions` | `(userId, createdAt DESC)`                             | Paginated transaction list                       |
| `deposits`            | `(userId, status)`, `(status, createdAt DESC)`          | User filter + admin queue                        |
| `withdrawals`         | `(userId, status)`, `(status, createdAt DESC)`          | User filter + admin queue                        |
| `positions`           | `(userId, status)`                                     | "Open positions for user" hot path               |
| `positions`           | `(symbol, status) WHERE status = 'OPEN'` (partial)     | Trade engine scan on each tick                   |
| `trade_history`       | `(userId, closedAt DESC)`                              | History pagination                               |
| `live_quotes`         | `(symbol, interval, startedAt)`                        | Chart range scan                                 |
| `notifications`       | `(userId, readAt)`                                     | Unread counter                                   |
| `sessions`            | `refreshTokenHash` unique                              | Refresh validation                               |
| `admin_logs`          | `(adminId, createdAt DESC)`, `(action, createdAt DESC)` | Audit search                                     |

## Relations

```
User 1 ─ 1 Wallet
User 1 ─ * WalletTransaction
User 1 ─ * Deposit          ── * BankAccount (M:1)
User 1 ─ * Withdrawal
User 1 ─ * Position         ── * TradeHistory (1:1 on close)
User 1 ─ * Notification
User 1 ─ * SupportTicket
User 1 ─ * Session

Admin (User with role) 1 ─ * AdminLog
Admin 1 ─ * Deposit (verifiedBy?)
Admin 1 ─ * Withdrawal (approvedBy?)
```

## Atomicity

Every wallet-mutating operation runs inside a single Prisma `$transaction`:

1. **Deposit approve** — update `deposits.status`, insert `wallet_transactions`, increment `wallets.balance`, insert `admin_logs`, insert `notifications`, emit WS.
2. **Withdraw approve** — update `withdrawals.status`, insert `wallet_transactions` (debit), decrement `wallets.balance`, insert `admin_logs`, emit WS. (Balance was reserved at request-time; this confirms.)
3. **Trade open** — read latest quote (Redis), insert `positions`, insert `wallet_transactions` (margin debit), decrement `wallets.balance` reserved-margin column, emit WS.
4. **Trade close** — compute realized P&L, insert `wallet_transactions` (margin return + P&L), increment `wallets.balance`, update `positions.status = CLOSED`, insert `trade_history`, emit WS.
5. **Admin manual adjust** — same pattern, plus `admin_logs`.

Concurrent updates to `wallets.balance` use `SELECT … FOR UPDATE` via Prisma's `$transaction(tx => …, { isolationLevel: 'Serializable' })`.

## Future extensions

- Partitioning `wallet_transactions` and `positions` by month if volume warrants — currently a single table.
- Read replica for analytics queries on the admin dashboard.
- Materialized views for "user lifetime P&L" and "exposure by symbol".
