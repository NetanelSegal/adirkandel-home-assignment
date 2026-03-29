# Task Manager

A task management app with React + TypeScript frontend and Node.js + Express + Prisma backend.

> Assignment brief: [ASSIGNMENT.md](./ASSIGNMENT.md)
> What I changed: [CHANGES.md](./CHANGES.md) and [MY_ASSIGNMENT_JOURNAL.md](./MY_ASSIGNMENT_JOURNAL.md)

## Overview

- Register and authenticate
- Create and manage tasks
- Add comments to tasks
- Assign tasks to team members
- Tag tasks
- Activity feed / audit log (tracks task, comment, and assignment changes; filterable, paginated)
- Task templates (save reusable task definitions, bulk-create from them)

## Tech Stack

**Frontend:** React 18, TypeScript, Vite, React Router, Tailwind CSS, Fetch API

**Backend:** Node.js, Express, TypeScript, Prisma ORM, PostgreSQL (Docker), JWT, bcrypt, Zod, Vitest + Supertest

## Prerequisites

- Node.js (v18+)
- npm
- Git
- Docker and Docker Compose

## Setup

### Backend

```bash
cd backend
npm install

# Create backend/.env with:
# DATABASE_URL="postgresql://taskmanager:taskmanager123@localhost:5432/taskmanager?schema=public"
# JWT_SECRET="..."   # dev: optional. production: required, min 32 chars
# PORT=5000          # optional, default 5000

# Start Postgres + migrate + seed in one go:
npm run db:setup

# Start dev server
npm run dev
```

Backend runs on `http://localhost:5000`.

If you pull schema changes, run `npm run db:migrate` before starting.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Dev server URL is printed by Vite (usually `http://localhost:5173`). Set `VITE_API_URL` if the API isn't at `http://localhost:5000/api`.

## Quick demo

After setup, log in with `john@example.com` / `password123`.

1. **Activity feed** -- open the Activity tab on the dashboard. Create/edit tasks, add comments, change assignees and watch events appear. Filters and Load more work.
2. **Templates** -- open Task templates. Create one, filter by category, bulk-create tasks from it. Only owners can edit/delete their own templates.

Run `cd backend && npm test` to run the integration tests (needs Postgres + `DATABASE_URL`).

## Project Structure

```
frontend/src/
  components/     React components
  pages/          Page components
  hooks/          Custom hooks
  services/       API client
  types/          TypeScript types
  utils/          Error helpers, formatting

backend/src/
  routes/         Express routes
  controllers/    Route handlers
  middleware/     Auth, error handling
  services/       Business logic + Prisma queries
  db/             Seed
  env.ts          Config (use this, not process.env)
  server.ts       Entry point
```

## API

### Auth

- `POST /api/auth/register` -- register
- `POST /api/auth/login` -- login
- `GET /api/auth/me` -- current user (needs `Authorization: Bearer <token>`)

### Users

- `GET /api/users` -- list users (public fields, auth required)

### Activity

- `GET /api/activity` -- paginated audit log. Optional query params: `taskId`, `userId`, `entityType` (TASK/COMMENT/ASSIGNMENT), `from`/`to` (ISO dates), `limit` (1-100), `offset`. Returns `{ items, total, limit, offset }`. Only shows entries for tasks you can access or actions you performed.

### Templates

- `GET /api/templates` -- list, optional `?category=`
- `POST /api/templates` -- create (title required)
- `PUT /api/templates/:id` -- update (owner only)
- `DELETE /api/templates/:id` -- delete (owner only)
- `POST /api/templates/:id/create-tasks` -- bulk create 1-50 tasks, body: `{ count?, assigneeIds? }`

### Tasks

- `GET /api/tasks` -- list with optional filters, includes user + assignments
- `GET /api/tasks/:id` -- single task with comments
- `POST /api/tasks` -- create. Body: `title` (required), optional `description`, `status`, `priority`, `assigneeIds`
- `PUT /api/tasks/:id` -- update. `assigneeIds` only accepted from the task owner
- `DELETE /api/tasks/:id` -- delete

### Comments

- `GET /api/comments?taskId=:id` -- list for a task
- `POST /api/comments` -- create
- `DELETE /api/comments/:id` -- delete

## Test Users

After seeding:

- `john@example.com` / `password123`
- `jane@example.com` / `password123`
- `bob@example.com` / `password123`

## Development

**Backend:**
- `npm run dev` -- dev server with hot reload
- `npm run typecheck` -- tsc
- `npm run build` -- production build
- `npm test` -- integration tests (Vitest + Supertest, needs `DATABASE_URL`)
- `npm run test:watch` -- watch mode

**Frontend:**
- `npm run dev` -- Vite dev server
- `npm run build` -- production build
- `npm run preview` -- preview production build

## Database

PostgreSQL via Docker. `npm run db:setup` handles everything (start container, migrate, seed).

- `npm run db:docker:up` / `db:docker:down` / `db:docker:restart`
- Default connection: `postgresql://taskmanager:taskmanager123@localhost:5432/taskmanager?schema=public`

## Troubleshooting

**DB issues:** Make sure Docker is running (`docker ps`), container is up (`npm run db:docker:up`), check logs (`docker logs task-manager-db`). To reset: `npm run db:docker:down && npm run db:docker:up && npm run db:migrate`.

**Port conflicts:** Backend defaults to 5000, frontend to 5173.

**Module not found:** Run `npm install` in both directories. Make sure Prisma client is generated (`npm run db:generate` in backend).
