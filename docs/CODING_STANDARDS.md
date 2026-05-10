# Coding Standards

## TypeScript

- `strict: true` everywhere. No `any` — use `unknown` and narrow.
- Prefer `type` for unions / DTOs, `interface` only when extending classes.
- Exhaustive switches: end with `assertNever(x)` so adding an enum value breaks the build.

## File / folder naming

- Files: `kebab-case.ts` for backend, `kebab-case.tsx` for components, **except** Next.js route files (`page.tsx`, `layout.tsx`, `loading.tsx`).
- One default export per React component file; component name matches the file name.
- NestJS: `<feature>.<kind>.ts` — e.g. `wallet.service.ts`, `wallet.controller.ts`, `wallet.module.ts`, `wallet.dto.ts`.

## Imports

- Path alias `@/*` for the app's `src/`, `@shared/*` for the cross-app `shared/` directory.
- No relative imports that go up more than two levels (`../../foo` ok, `../../../foo` not).
- Group: stdlib / external → `@shared/*` → `@/*` → relative.

## Error handling (backend)

- Throw NestJS exceptions (`BadRequestException`, `ForbiddenException`, `NotFoundException`) — the global `HttpExceptionFilter` shapes them into the standard envelope.
- Domain errors that don't map cleanly to HTTP codes throw a tagged error class (e.g. `InsufficientBalanceError`); the filter maps them to 400/422 with a stable `error` code.
- Never catch and swallow — log and rethrow, or transform to a typed error.

## Validation

- Every controller method that accepts a body uses a DTO class with `class-validator` decorators.
- Global `ValidationPipe` is `whitelist: true, forbidNonWhitelisted: true, transform: true` — drops unknown fields and coerces query/body types.

## Money

- Always `Decimal` (Prisma) on the way in/out. Never `Number` arithmetic on currency values.
- Helper `toMoney(input: string | number): Decimal` lives in `backend/src/common/money.ts` (added in Agent 4 / 6).

## Prisma access

- Never instantiate `PrismaClient` directly in a service — inject `PrismaService`.
- Wallet-mutating logic must use `prisma.$transaction(async (tx) => …, { isolationLevel: 'Serializable' })`.
- Soft-delete-aware finds use a base helper that adds `deletedAt: null`.

## React (frontend)

- Server Components by default. Add `'use client'` only when needed (state, effects, browser APIs).
- Data fetching: React Query for client-side, Next's `fetch` for server-side; never mix them in the same component.
- Form state: `react-hook-form` with `zod` resolvers (deps to add when forms land).
- Tailwind: no inline `style={{ … }}` for layout. Use Tailwind utilities; design tokens go in `tailwind.config.ts` `theme.extend`.
- Animations: Framer Motion `motion` components for entry/exit; CSS for trivial hover transitions.

## Comments

- Default to none — names should explain.
- Comment only when WHY is non-obvious (a regulatory constraint, a workaround, a subtle invariant). Don't restate the code.

## Tests

- Backend: Jest + Supertest. Each module has `*.spec.ts` (unit) and `*.e2e-spec.ts` (integration against a test DB).
- Wallet and trade tests use a real Postgres (testcontainers or a docker-compose `postgres-test` service) — never mock the DB.
- Frontend: React Testing Library + Vitest (decision finalized in Agent 10).

## Commits / PRs

- Conventional commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
- Each PR scopes one agent domain or one feature. No mixed concerns.
