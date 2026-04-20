# Issue Tracker

Full-stack issue tracker built with React + TypeScript + Flask.

**Maintainer:** [@happyxuchen](https://github.com/happyxuchen)

**Repository:** [github.com/happyxuchen/issue-tracker](https://github.com/happyxuchen/issue-tracker)  
If you use a different repository name on GitHub, replace `issue-tracker` in the clone URL and remote below.

## Clone

```bash
git clone https://github.com/happyxuchen/issue-tracker.git
cd issue-tracker
```

## Publish to GitHub (first time)

1. On [GitHub](https://github.com/new), create a **new** empty repository (e.g. name `issue-tracker`). Do **not** add a README, `.gitignore`, or license there if you already have them locally.
2. In this project directory:

```bash
git remote add origin https://github.com/happyxuchen/issue-tracker.git
git add .
git commit -m "Initial commit: issue tracker full stack"
git push -u origin master
```

If your default branch on GitHub is `main`, either rename locally (`git branch -m main`) before the first push, or push with `git push -u origin master:main`.

With [GitHub CLI](https://cli.github.com/) (`gh auth login` first):

```bash
gh repo create happyxuchen/issue-tracker --private --source=. --remote=origin --push
```

Adjust `--public` / `--private` and repo name as you prefer.

## What Is Implemented

- User auth flow (`register`, `login`, `logout`, `me`)
- User-scoped issue CRUD (visible to creator or assignee)
- Status workflow: `todo` → `in_progress` → `review` → `done`
- Assignee selection; assignment filter (`all` / `created` / `assigned`)
- Issue comments and activity timeline
- Server-side pagination, filtering, searching, and sorting for issues
- Flask-Migrate migration workflow
- Backend API tests with `pytest`
- Dockerized backend + frontend (`docker-compose`)
- Optional SMTP email when a new ticket is created

## Tech Stack

- Frontend: React + TypeScript + Vite
- Backend: Flask + SQLAlchemy
- Database: SQLite (default)

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
flask --app app:create_app db upgrade
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Migration Commands

```bash
flask --app app:create_app db migrate -m "your migration message"
flask --app app:create_app db upgrade
```

## Run Tests

```bash
PYTHONPATH=backend backend/venv/bin/pytest backend/tests
```

```bash
cd frontend && npm test -- --run && npm run build
```

## CI (GitHub Actions)

This repo includes `.github/workflows/ci.yml`.  
On each push/PR, GitHub Actions will run:

- Backend: `pytest backend/tests`
- Frontend: `npm test`
- Frontend build: `npm run build`

## Ticket Email Notification

When a ticket is created, the backend can send email to the creator/assignee.

Set these environment variables before starting the backend:

```bash
export MAIL_ENABLED=true
export MAIL_HOST=smtp.gmail.com
export MAIL_PORT=587
export MAIL_USERNAME="your_smtp_user"
export MAIL_PASSWORD="your_smtp_password_or_app_password"
export MAIL_USE_TLS=true
export MAIL_FROM="your-email@example.com"

# optional: comma-separated extra recipients
export MAIL_DEFAULT_RECIPIENTS="qa@example.com,pm@example.com"

# optional: used in email content
export APP_BASE_URL="http://localhost:5173"
```

## Docker

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
