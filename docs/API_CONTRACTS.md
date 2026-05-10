# REST API Contracts

Base URL (dev): `http://localhost:4000`
All endpoints accept and return JSON. Auth uses `Authorization: Bearer <accessToken>` unless marked Public.

DTO shapes referenced below live in [`shared/`](../shared/) and are used by both backend (validation) and frontend (typing).

---

## Auth — `/auth`

| Method | Path                | Auth   | Body / Query                      | Response                                   |
| ------ | ------------------- | ------ | --------------------------------- | ------------------------------------------ |
| POST   | `/auth/signup`      | Public | `SignupDTO`                       | `{ user, accessToken, refreshToken }`      |
| POST   | `/auth/login`       | Public | `LoginDTO`                        | `{ user, accessToken, refreshToken }`      |
| POST   | `/auth/refresh`     | Public | `{ refreshToken }`                | `{ accessToken, refreshToken }`            |
| POST   | `/auth/logout`      | User   | `{ refreshToken }`                | `204`                                      |
| GET    | `/auth/me`          | User   | —                                 | `User`                                     |

## Users — `/users`

| Method | Path                | Auth   | Body                              | Response             |
| ------ | ------------------- | ------ | --------------------------------- | -------------------- |
| GET    | `/users/me`         | User   | —                                 | `User`               |
| PATCH  | `/users/me`         | User   | `UpdateProfileDTO`                | `User`               |
| POST   | `/users/me/avatar`  | User   | multipart `file`                  | `{ avatarUrl }`      |

## Wallet — `/wallet`

| Method | Path                          | Auth   | Body / Query                | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| GET    | `/wallet`                     | User   | —                           | `Wallet`                  |
| GET    | `/wallet/transactions`        | User   | `?page&limit&type`          | `Paginated<WalletTxn>`    |

## Deposits — `/deposits`

| Method | Path                          | Auth   | Body                        | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| GET    | `/deposits/bank-accounts`     | User   | —                           | `BankAccount[]`           |
| POST   | `/deposits`                   | User   | `CreateDepositDTO` (multipart, `screenshot`, `utr`, `bankAccountId`, `amount`) | `Deposit` |
| GET    | `/deposits`                   | User   | `?page&limit&status`        | `Paginated<Deposit>`      |
| GET    | `/deposits/:id`               | User   | —                           | `Deposit`                 |

## Withdrawals — `/withdrawals`

| Method | Path                          | Auth   | Body                        | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| POST   | `/withdrawals`                | User   | `CreateWithdrawalDTO`       | `Withdrawal`              |
| GET    | `/withdrawals`                | User   | `?page&limit&status`        | `Paginated<Withdrawal>`   |

## Trading — `/trade`

| Method | Path                          | Auth   | Body                        | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| POST   | `/trade/open`                 | User   | `OpenPositionDTO`           | `Position`                |
| POST   | `/trade/:id/close`            | User   | —                           | `Position` (status CLOSED)|
| PATCH  | `/trade/:id/sl-tp`            | User   | `UpdateSlTpDTO`             | `Position`                |

## Positions — `/positions`

| Method | Path                | Auth   | Query                  | Response                  |
| ------ | ------------------- | ------ | ---------------------- | ------------------------- |
| GET    | `/positions`        | User   | `?status` (OPEN/CLOSED)| `Position[]`              |
| GET    | `/positions/:id`    | User   | —                      | `Position`                |

## History — `/history`

| Method | Path                          | Auth   | Query                       | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| GET    | `/history/trades`             | User   | `?page&limit&from&to`       | `Paginated<TradeHistory>` |

## Notifications — `/notifications`

| Method | Path                            | Auth   | Body                | Response                       |
| ------ | ------------------------------- | ------ | ------------------- | ------------------------------ |
| GET    | `/notifications`                | User   | `?unreadOnly`       | `Paginated<Notification>`      |
| POST   | `/notifications/:id/read`       | User   | —                   | `Notification`                 |
| POST   | `/notifications/read-all`       | User   | —                   | `{ count }`                    |

## Upload — `/upload`

| Method | Path                | Auth   | Body                          | Response          |
| ------ | ------------------- | ------ | ----------------------------- | ----------------- |
| POST   | `/upload/signature` | User   | `{ folder }`                  | Cloudinary signed params |

## Market Data — `/market`

| Method | Path                              | Auth   | Query                  | Response               |
| ------ | --------------------------------- | ------ | ---------------------- | ---------------------- |
| GET    | `/market/symbols`                 | User   | `?category`            | `Symbol[]`             |
| GET    | `/market/quotes`                  | User   | `?symbols=eu,gj,…`     | `Quote[]`              |
| GET    | `/market/quotes/:symbol/ohlc`     | User   | `?interval&from&to`    | `OHLC[]`               |

## Tickets — `/tickets`

| Method | Path                          | Auth   | Body                        | Response                  |
| ------ | ----------------------------- | ------ | --------------------------- | ------------------------- |
| POST   | `/tickets`                    | User   | `CreateTicketDTO`           | `Ticket`                  |
| GET    | `/tickets`                    | User   | `?status`                   | `Ticket[]`                |
| GET    | `/tickets/:id`                | User   | —                           | `Ticket` (with messages)  |
| POST   | `/tickets/:id/messages`       | User   | `{ message }`               | `TicketMessage`           |

---

## Admin — `/admin/*`

All admin endpoints require `RolesGuard([ADMIN, SUPER_ADMIN])`.

| Method | Path                                        | Body                          | Response                  |
| ------ | ------------------------------------------- | ----------------------------- | ------------------------- |
| GET    | `/admin/dashboard`                          | —                             | `AdminDashboardStats`     |
| GET    | `/admin/users`                              | `?page&limit&search&status`   | `Paginated<User>`         |
| PATCH  | `/admin/users/:id/freeze`                   | `{ frozen: boolean }`         | `User`                    |
| PATCH  | `/admin/users/:id/wallet`                   | `AdjustWalletDTO`             | `Wallet`                  |
| GET    | `/admin/deposits`                           | `?status&page&limit`          | `Paginated<Deposit>`      |
| POST   | `/admin/deposits/:id/approve`               | —                             | `Deposit`                 |
| POST   | `/admin/deposits/:id/reject`                | `{ reason }`                  | `Deposit`                 |
| GET    | `/admin/withdrawals`                        | `?status&page&limit`          | `Paginated<Withdrawal>`   |
| POST   | `/admin/withdrawals/:id/approve`            | —                             | `Withdrawal`              |
| POST   | `/admin/withdrawals/:id/reject`             | `{ reason }`                  | `Withdrawal`              |
| GET    | `/admin/positions`                          | `?status&userId`              | `Paginated<Position>`     |
| POST   | `/admin/positions/:id/force-close`          | `{ reason }`                  | `Position`                |
| GET    | `/admin/bank-accounts`                      | —                             | `BankAccount[]`           |
| POST   | `/admin/bank-accounts`                      | `BankAccountDTO`              | `BankAccount`             |
| PATCH  | `/admin/bank-accounts/:id`                  | `Partial<BankAccountDTO>`     | `BankAccount`             |
| DELETE | `/admin/bank-accounts/:id`                  | —                             | `204`                     |
| GET    | `/admin/audit-logs`                         | `?page&limit&adminId&action`  | `Paginated<AdminLog>`     |
| GET    | `/admin/tickets`                            | `?status`                     | `Paginated<Ticket>`       |
| POST   | `/admin/tickets/:id/messages`               | `{ message }`                 | `TicketMessage`           |
| PATCH  | `/admin/tickets/:id/status`                 | `{ status }`                  | `Ticket`                  |
| GET    | `/admin/exposure`                           | —                             | Open exposure by symbol   |
| PATCH  | `/admin/market/:symbol/visibility`          | `{ visible: boolean }`        | `Symbol`                  |

---

## Error envelope

All error responses use the same shape (set by the global filter):

```json
{
  "statusCode": 400,
  "error": "VALIDATION_ERROR",
  "message": "amount must be a positive number",
  "details": { "field": "amount" },
  "timestamp": "2026-05-09T12:00:00.000Z"
}
```

## Pagination envelope

```ts
type Paginated<T> = {
  data: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};
```
