# TaskFlow – Full Stack Task Management App

A full stack task manager built with **React + Redux Toolkit** on the frontend and **Python + FastAPI** on the backend, with **JWT authentication** and a **PostgreSQL** database via **SQLAlchemy** (async).

## Features

- **Auth:** sign up, log in (OAuth2 password flow), JWT access tokens, passwords hashed with bcrypt
- **Tasks:** create, edit, delete, and cycle status (To do → In progress → Done)
- **Priorities and due dates**, with overdue tasks highlighted
- **Search, filter** (status, priority), **sort** and **pagination**, all done server-side
- **Dashboard stats:** counts by status, plus overdue
- **Per-user data isolation:** users can only see and change their own tasks
- **Protected routes** in React; the session survives a page reload and logs out when the token expires
- **Auto-generated API docs** at `/docs` (Swagger UI) and `/redoc`
- **Pytest suite** covering auth, validation, CRUD, filtering, pagination and access control

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Redux Toolkit, React Router, Tailwind CSS, Vite |
| Backend  | Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), PyJWT, bcrypt |
| Database | PostgreSQL (asyncpg); SQLite also works for quick local runs |
| Testing  | Pytest, pytest-asyncio, HTTPX |

## Project structure

```
taskflow/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, CORS, routers
│   │   ├── config.py        # settings from env / .env
│   │   ├── database.py      # async engine + session dependency
│   │   ├── models.py        # SQLAlchemy models: User, Task
│   │   ├── schemas.py       # Pydantic request/response models
│   │   ├── security.py      # password hashing, JWT, current-user dependency
│   │   └── routers/
│   │       ├── auth.py      # /api/auth/register, /login, /me
│   │       └── tasks.py     # /api/tasks CRUD, filters, stats
│   └── tests/               # Pytest API tests
├── frontend/
│   └── src/
│       ├── api/client.js    # fetch wrapper with JWT + error handling
│       ├── app/store.js     # Redux store
│       ├── features/        # authSlice, tasksSlice
│       ├── components/      # ProtectedRoute, TaskCard, TaskFormModal
│       └── pages/           # Login/Register, Dashboard
└── docker-compose.yml       # local PostgreSQL
```

## Running locally

### 1. Database

With Docker:

```bash
docker compose up -d
```

No Docker? Skip this step and use SQLite instead (see the comment in `backend/.env.example`).

### 2. Backend (http://localhost:8000)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set JWT_SECRET_KEY
uvicorn app.main:app --reload
```

The API docs are at http://localhost:8000/docs.

### 3. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to the backend, so open http://localhost:5173 and create an account.

### Tests

```bash
cd backend
pytest
```

## API overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | `/api/auth/register` | Create an account |
| POST   | `/api/auth/login` | Get a JWT (form fields: `username` = email, `password`) |
| GET    | `/api/auth/me` | Current user |
| GET    | `/api/tasks` | List tasks: `status`, `priority`, `search`, `sort`, `page`, `size` |
| GET    | `/api/tasks/stats` | Counts by status, plus overdue |
| POST   | `/api/tasks` | Create a task |
| GET    | `/api/tasks/{id}` | Get one task |
| PATCH  | `/api/tasks/{id}` | Update some fields |
| DELETE | `/api/tasks/{id}` | Delete a task |
