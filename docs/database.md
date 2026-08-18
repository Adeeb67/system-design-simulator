# Database Schema & Data Models

## Technology Stack
- SQLAlchemy 2.0 ORM
- SQLite (Local development) / PostgreSQL (Production ready)

## Schema Overview
- `users`: User credentials, password hashes, registration dates.
- `projects`: Project metadata, ownership user_id, JSON architecture state.
- `project_versions`: Immutable snapshots of historical project revisions.
- `simulations`: Audit record of simulation runs, workload parameters, and scores.
- `challenge_attempts`: Track completed challenges and verification SLA pass/fail status.
