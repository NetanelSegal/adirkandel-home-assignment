# Submission notes

## What I fixed

- Auth flow (login → dashboard, stuck loading state, redundant `/auth/me` calls)
- Security: SQL injection in search, XSS in comments, missing task/comment access control, weak JWT secret
- Database: unique constraints on email/username, enums for status/priority
- Moved business logic out of controllers into a service layer
- Zod validation on all routes (422 + structured error details)
- Frontend error handling: 422 responses show per-field hints on login/register forms, consistent `getErrorMessage` usage across components
- See `MY_ASSIGNMENT_JOURNAL.md` for the full 20-item issue list

## Features

| Option | What I built |
| ------ | ------------ |
| **D – Activity feed** | `ActivityLog` table, logging on task/comment/assignment mutations (transactional), `GET /api/activity` with filters + EXISTS-based visibility, dashboard feed with load-more pagination |
| **F – Task templates** | `TaskTemplate` table, CRUD + bulk create endpoint (`POST /templates/:id/create-tasks`), template library UI with categories, "Save as template" button on owned tasks |

## Tests

`cd backend && npm test` — 40 integration tests (Vitest + Supertest). Covers auth, tasks, comments, activity feed, and template CRUD including edge cases (422 validation, 404 access control, bulk creation with assignees).

Needs PostgreSQL + `DATABASE_URL` in `.env`.

## Known limitations

- Activity visibility: you can see entries for tasks you have access to, plus your own actions (so "task deleted" events you triggered stay visible).
- No toast/notification system — errors are inline only.
- Creative feature not yet implemented.
