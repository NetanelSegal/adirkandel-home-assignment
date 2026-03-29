# Problems

## Changelog

- **2026-03-29 — Client error handling:** Added `apiError.ts` helpers (`isApiClientError`, `fieldErrorsFromValidationDetails`, `summarizeFormApiError`) to parse Zod v4 treeify validation details from 422 responses. Login and Register now show per-field error messages on validation failure + `aria-invalid`/`aria-describedby`. TemplateLibrary and TaskList catch blocks switched to `getErrorMessage` for consistency. Also typed the Register `handleChange` properly and wired up `htmlFor`/`id` on form labels.
- **2026-03-29 — Activity & audit remediation:** Split assignee audit into separate `ASSIGNMENT` entity-type rows (instead of embedding in `TASK` updates). `logActivity` now takes an optional tx client so audit rows are written in the same transaction as the mutation. Activity listing switched from loading all task IDs into an `IN` clause to a parameterized `EXISTS` subquery. Frontend `useActivity` now supports load-more pagination. Seed data aligned. Tests at 40 cases.
- **2026-03-29 — Features (D + F), schema, tests, UI:** Migration adds `@unique` on email/username/tag name, `@@unique` on join tables, `TaskStatus`/`TaskPriority` enums, `ActivityLog` and `TaskTemplate` models. Built out activity service + routes + Zod schemas, template CRUD + bulk create endpoint. Frontend hooks and components for both. Extracted `createApp` so tests can mount the app without listening. 38 integration tests covering auth, tasks, comments, activity, and templates.
- **2026-03-29 — API integration coverage & seed:** Extended tests to 38 for activity (pagination, date filter, inaccessible task → 404) and templates (Zod 422, owner-only edit/delete, bulk create with assignees). Seed now includes template and activity fixtures.
- **2026-03-29 — Frontend API client:** Centralized fetch wrappers with auth headers in `api.ts`.
- **2026-03-29 — Prisma service layer:** Moved business logic from controllers into `services/` (user, task, comment, auth). Controllers just handle HTTP and validation now.
- **2026-03-28 — Refactor / tests:** Split Zod schemas by domain, added `treeifyError` for structured validation errors. Set up Vitest + Supertest. Task delete uses a transaction to clean up relations. Frontend `useApi` hook.
- **2026-03-28 — Comments, assignees, Zod:** Rich task includes with user + assignments. Assignee replace on create/update. `GET /api/users`. Frontend `CommentSection`, `AssigneePicker`, `useUsers`.

### Assignment deliverables

| Requirement | What I did |
| ----------- | ---------- |
| Improve codebase | Fixed 20 issues (see table below), added service layer, Zod validation, tests |
| **Option D** – Activity feed | `ActivityLog` model, `GET /api/activity` with filters, dashboard activity panel with pagination |
| **Option F** – Task templates | `TaskTemplate` model, full CRUD + bulk create endpoint, template library UI, "Save as template" on tasks |
| **Creative feature** | TBD |
| Docs | This file + README + CHANGES.md |
| Tests | 40 integration tests (`npm test` in `backend/`) |

### Issue tracker (20 items)

| #   | Issue                                        | Fix                                                                                                        | Status       |
| --- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------ |
| 1   | Stuck on "Loading…" after `/auth/me` 401     | Clear token + end loading on auth/me failure                                                               | Fixed        |
| 2   | Login does not reach dashboard               | Single auth context; routes read same user state                                                           | Fixed        |
| 3   | New tasks only after full page refresh       | Lift `useTasks` to Dashboard, pass down as props                                                           | Fixed        |
| 4   | Redundant `/auth/me` calls                   | One bootstrap call (StrictMode still doubles in dev)                                                       | Partial      |
| 5   | SQL injection in task search                 | Use Prisma `contains` + `insensitive` instead of raw SQL                                                   | Fixed        |
| 6   | XSS via comment HTML                         | Render comments as text nodes, no `dangerouslySetInnerHTML`                                                | Fixed        |
| 7   | Task by ID without access control            | Added `taskAccess` check (owner or assignee), 404 if denied                                                | Fixed        |
| 8   | Comments without proper auth                 | Check task access on read/write; delete limited to author or task owner                                    | Fixed        |
| 9   | Weak JWT secret in production                | Require ≥32 char secret in prod or throw on startup                                                        | Fixed (prod) |
| 10  | Ad hoc env and error handling                | `env.ts` for config, `normalizeRouteError` for Prisma codes, error middleware, `HttpError` class           | Partial      |
| 11  | No structured input validation               | Zod schemas + `treeifyError` → 422 with `details` on all routes                                           | Partial      |
| 12  | email/username not unique in DB              | `@unique` constraints, duplicate check on register (400), `P2002` → 409                                   | Fixed        |
| 13  | Free-form task status / priority             | Prisma enums `TaskStatus`/`TaskPriority`, Zod validation on input                                         | Fixed        |
| 14  | Frontend default API URL wrong port          | Default to `http://localhost:5000/api`                                                                     | Fixed        |
| 15  | Shallow frontend error UX                    | `summarizeFormApiError` for 422 field hints on auth forms, `getErrorMessage` everywhere else               | Fixed        |
| 16  | N+1 queries on lists                         | Prisma `include` for tasks, comments, activity                                                             | Partial      |
| 17  | Unhandled async / inconsistent errors        | `try/catch` + `next(normalizeRouteError)` on all routes                                                    | Fixed        |
| 18  | Loose typing                                 | Added FE types for activity + templates; BE query params typed to enums                                    | Partial      |
| 19  | Assignees underused                          | `assigneeIds` on create/update (owner-only on update), `GET /api/users`, picker UI                        | Fixed        |
| 20  | Comments not visible in UI                   | `CommentSection` component, task responses include relations                                               | Fixed        |

**Error handling approach:** Custom error classes (`HttpError`, `ValidationError`) with Prisma error code mapping in `normalizeRouteError`. Validation errors return 422 + structured `details`. Auth uses `req.user` from `verifyToken` middleware.

**JWT/env:** Replaced `process.env.JWT_SECRET || 'fallback-secret'` with `env.ts` that enforces a strong secret in prod. Tokens expire in 7 days.

**Still could improve:** #4 (double auth/me in dev), #10 (global error boundary), #16 (deeper query optimization), #18 (more strict FE types).
