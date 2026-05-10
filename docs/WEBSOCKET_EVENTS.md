# WebSocket Events

Single Socket.IO namespace at `/` on the backend (port 4000 in dev).

## Connection

Client connects with the JWT in the `auth` payload:

```ts
const socket = io(process.env.NEXT_PUBLIC_WS_URL, {
  auth: { token: accessToken },
  transports: ['websocket'],
  reconnection: true,
});
```

On `connection` the gateway:
1. Verifies the JWT (same secret as REST).
2. Joins `user:{userId}` and `market` rooms.
3. If user role is `ADMIN` or `SUPER_ADMIN`, also joins `admin`.

If the JWT is invalid the connection is rejected with reason `unauthorized`.

## Direction legend

- **S→C** — server pushes to client.
- **C→S** — client emits to server.

## Events

| Event                       | Direction | Room                  | Payload                                                                                                | Notes                                                          |
| --------------------------- | --------- | --------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `quote:tick`                | S→C       | `market`              | `{ symbol: string, bid: number, ask: number, last: number, timestamp: number }`                        | High frequency. Throttled per symbol to ~5/s.                  |
| `quote:batch`               | S→C       | `market`              | `{ ticks: QuoteTick[] }`                                                                               | Initial snapshot on connect, plus batched delivery if backpressure. |
| `position:opened`           | S→C       | `user:{userId}`       | `Position`                                                                                             | Echoed after successful `POST /trade/open`.                    |
| `position:pnl_update`       | S→C       | `user:{userId}`       | `{ positionId: string, currentPrice: number, unrealizedPnl: number, marginLevel: number }`             | Emitted whenever the price moves enough to change P&L.         |
| `position:closed`           | S→C       | `user:{userId}`       | `Position` (status `CLOSED`)                                                                           | After user-close, SL/TP hit, or admin force-close.             |
| `wallet:updated`            | S→C       | `user:{userId}`       | `{ balance: number, equity: number, freeMargin: number, marginLevel: number }`                         | After deposit approved, withdrawal debited, trade open/close.  |
| `notification:new`          | S→C       | `user:{userId}`       | `Notification`                                                                                         |                                                                |
| `deposit:status_changed`    | S→C       | `user:{userId}`       | `Deposit`                                                                                              | When admin approves or rejects.                                |
| `withdraw:status_changed`   | S→C       | `user:{userId}`       | `Withdrawal`                                                                                           | When admin approves or rejects.                                |
| `admin:exposure_update`     | S→C       | `admin`               | `{ symbol: string, netLots: number, openPositions: number }`                                           | Periodic broadcast for the exposure dashboard.                 |
| `admin:user_event`          | S→C       | `admin`               | `{ userId: string, type: 'SIGNUP' \| 'DEPOSIT_REQUEST' \| 'WITHDRAW_REQUEST' \| 'TICKET_OPENED' }`     | Real-time admin feed.                                          |
| `subscribe:symbols`         | C→S       | —                     | `{ symbols: string[] }`                                                                                | Optional — narrow `quote:tick` to selected symbols.            |
| `unsubscribe:symbols`       | C→S       | —                     | `{ symbols: string[] }`                                                                                |                                                                |

Event name constants live in [`shared/websocket.ts`](../shared/websocket.ts) — both backend and frontend import from there to avoid string drift.

## Throttling and ordering

- `quote:tick` is throttled per symbol on the backend; clients should not assume every upstream tick arrives.
- `position:pnl_update` is debounced per position (~250ms) to avoid React re-render storms.
- All ordered events for a single user (open → close, status changes) are emitted from the same gateway worker so order is preserved.

## Disconnect / reconnect

- On reconnect, client SHOULD re-fetch `/positions?status=OPEN` and `/wallet` via REST — the gateway does not replay missed events.
- Client SHOULD re-emit `subscribe:symbols` with its current symbol set.
