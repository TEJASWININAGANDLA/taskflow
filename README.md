# TaskFlow — Project & Task Management

A full-stack project management app with role-based access control. Create projects, build teams, assign tasks, and track progress on a kanban board.

**Stack:** React + Vite (frontend) · Node.js + Express (REST API) · PostgreSQL (database)

---

## Features

- **Authentication** — signup / login with bcrypt password hashing and JWT sessions. The first registered account becomes the workspace admin.
- **Projects & teams** — create projects, add members by email, assign per-project roles (admin / member), transfer/share ownership.
- **Tasks** — create, assign, prioritize (low/medium/high), set due dates, and move through statuses (To Do → In Progress → Done) on a kanban board.
- **Dashboard** — live stats for total/open/overdue tasks, a completion gauge, and your personal task queue.
- **Role-based access control** — enforced on the server for every mutation (see the matrix below).

### Permission matrix

| Action | Global admin | Project admin | Project member |
|---|---|---|---|
| See all projects | ✅ | own only | own only |
| Create project | ✅ | ✅ | ✅ |
| Edit / delete project | ✅ | ✅ | ❌ |
| Add / remove members, set roles | ✅ | ✅ | ❌ |
| Create task | ✅ | ✅ | ✅ |
| Reassign task | ✅ | ✅ | ❌ |
| Edit task status/details | ✅ | ✅ | own + assigned only |
| Delete task | ✅ | ✅ | creator only |

A project can never be left without at least one admin.

---

## Local development

**Prerequisites:** Node.js 18+ and a running PostgreSQL instance.

```bash
# 1. Install all dependencies (root, server, client)
npm run install:all

# 2. Configure the server
cp server/.env.example server/.env
# edit server/.env and set DATABASE_URL + JWT_SECRET

# 3. Run the API (terminal 1) — migrations run automatically on boot
npm run dev:server

# 4. Run the Vite dev server (terminal 2)
npm run dev:client
# open http://localhost:5173  (proxies /api to localhost:4000)
```

To test the production build locally:

```bash
npm run build      # builds the client into client/dist
npm start          # server serves the API + the built client on PORT
```

---

## Deploying to Railway

The app deploys as a **single service** (Express serves both the API and the built React app) plus a **PostgreSQL plugin**.

1. **Push this repo to GitHub.**
2. In [Railway](https://railway.app), create a **New Project → Deploy from GitHub repo** and select it.
3. Add a database: **New → Database → PostgreSQL.** Railway injects a `DATABASE_URL` variable into your service automatically.
4. In your service’s **Variables**, add:
   - `JWT_SECRET` — a long random string (e.g. run `openssl rand -hex 32`)
   - `NODE_ENV` — `production`
   - (`DATABASE_URL` and `PORT` are provided by Railway — don’t set them manually.)
5. Railway reads `railway.json` / `nixpacks.toml` and runs `npm run build`, then `npm start`. The schema migrates automatically on first boot.
6. Open the generated URL. The **first account you sign up** becomes the admin.

Health check endpoint: `GET /api/health`.

---

## API reference

All routes are prefixed with `/api`. Authenticated routes require `Authorization: Bearer <token>`.

```
POST   /auth/signup                      { name, email, password }
POST   /auth/login                       { email, password }
GET    /auth/me
GET    /users

GET    /dashboard

GET    /projects
POST   /projects                         { name, description? }
GET    /projects/:id
PUT    /projects/:id                      (admin) { name, description? }
DELETE /projects/:id                      (admin)

POST   /projects/:id/members              (admin) { email, role? }
PUT    /projects/:id/members/:userId      (admin) { role }
DELETE /projects/:id/members/:userId      (admin)

GET    /projects/:id/tasks?status=&assignee=me
POST   /projects/:id/tasks                { title, description?, status?, priority?, assignee_id?, due_date? }
PUT    /projects/:id/tasks/:taskId
DELETE /projects/:id/tasks/:taskId
```

---

## Project structure

```
taskflow/
├── package.json          # root scripts (build / start / dev)
├── railway.json          # Railway build & deploy config
├── nixpacks.toml         # Node 20 build environment
├── server/
│   └── src/
│       ├── index.js          # Express app, static serving, error handling
│       ├── config/db.js      # pg pool + transaction helper
│       ├── db/               # schema.sql + migration runner
│       ├── middleware/auth.js# JWT auth + RBAC guards
│       ├── controllers/      # auth, project, task, dashboard
│       ├── routes/           # route → middleware → controller wiring
│       └── utils/            # jwt + validation helpers
└── client/
    └── src/
        ├── App.jsx           # router + protected routes
        ├── api/client.js     # fetch wrapper with token handling
        ├── context/          # auth + toast providers
        ├── components/       # Layout, modals, task card, members panel
        └── pages/            # AuthPage, Dashboard, Projects, ProjectDetail
```

---

## Notes

- Passwords are hashed with bcrypt (cost 12 via bcryptjs default 10 rounds here); plaintext is never stored.
- Auth endpoints are rate-limited (50 requests / 15 min) to slow brute-force attempts.
- The database schema uses foreign keys with cascade deletes and check constraints, so deleting a project cleans up its tasks and memberships automatically.
