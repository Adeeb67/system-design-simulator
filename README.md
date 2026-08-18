# System Design Simulator

**Interactive system architecture simulation and evaluation platform**

---

![Frontend](https://img.shields.io/badge/Frontend-Next.js%20%7C%20React%20%7C%20TypeScript-000000?logo=nextdotjs&logoColor=white)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-3776AB?logo=python&logoColor=white)
![Database](https://img.shields.io/badge/Database-SQLite%20%7C%20PostgreSQL-4479A1?logo=postgresql&logoColor=white)
![Simulation](https://img.shields.io/badge/Simulation-Engine%20%7C%20Python-FF7043)
![Testing](https://img.shields.io/badge/Testing-Pytest%20%7C%20Jest-4C566A)
![License](https://img.shields.io/badge/License-Not%20Specified-lightgrey)

---

## Project Overview

System Design Simulator enables users to design, configure, and evaluate distributed system architectures through an interactive canvas.  It targets engineering students, interview candidates, and developers who want to explore design trade‑offs without provisioning real infrastructure.

* **Design** – Drag‑and‑drop components (clients, load balancers, app servers, databases, caches, etc.) onto a canvas, connect them, and configure instance counts, autoscaling rules, and replication settings.
* **Simulate** – Run a traffic model that generates realistic request patterns. The simulation engine computes latency percentiles, component utilization, and identifies single points of failure (SPOFs).
* **Score** – A deterministic scoring model reports a 100‑point System Design Score broken into Reliability and Performance dimensions, applying penalties for SPOFs and bonuses for redundancy.
* **Review** – An AI‑driven reviewer analyses the latest simulation results and generates concise architectural feedback, highlighting bottlenecks and recommendations.

## Key Features

- Interactive architecture canvas with configurable components
- Real‑time system simulation (traffic, latency, utilization)
- Automatic SPOF detection and classification
- Deterministic reliability and performance scoring
- AI‑generated architectural review and bottleneck analysis
- Cost estimation for cloud resources
- What‑if comparison of alternative designs
- Built‑in challenges and learning mode for interview preparation
- Observability dashboard displaying latency percentiles, utilization, and scoring breakdown

## Architecture

```mermaid
graph LR
    subgraph Frontend[Frontend (Next.js)]
        FE[React UI]
    end
    subgraph Backend[Backend (FastAPI)]
        API[REST API]
        Engine[Simulation Engine]
        DB[(Database)]
        AI[AI Review Service]
    end
    FE -->|HTTP| API
    API --> Engine
    Engine --> DB
    Engine --> AI
    AI --> DB
```

The frontend communicates with the FastAPI backend via REST endpoints. The backend orchestrates the simulation engine, persists data in SQLite (development) or PostgreSQL (production), and invokes the AI review module to produce human‑readable feedback.

## Simulation Engine

The engine models a distributed system as a directed graph of component nodes and edges. It evaluates the architecture by:

- Generating traffic according to configurable patterns (constant, spike, etc.)
- Calculating per‑component latency based on queueing theory and instance capacity
- Producing P50, P95, and P99 latency percentiles for the overall system
- Detecting SPOFs through graph analysis (`GraphAnalyzer.find_spof_details()`)
- Computing utilization for each node and flagging bottlenecks using threshold rules
- Applying autoscaling logic and replica redundancy where configured
- Running failure injection scenarios to assess resilience

The results feed the scoring subsystem and the AI review pipeline.

## AI Architectural Review

The AI review service consumes the latest `SimulationResults` and produces a structured review:

- **Strengths** – Highlights redundancy, healthy utilization, and cost‑effective choices.
- **Weaknesses** – Points out SPOFs, under‑utilized resources, or missing redundancy.
- **Bottleneck analysis** – Uses utilization thresholds (<70 % healthy, 70‑85 % elevated, >85 % bottleneck, >95 % severe) to determine whether a component limits throughput.
- **Recommendations** – Suggests concrete actions such as scaling out a server cluster, adding read replicas, or adjusting autoscaling policies.

The review is deterministic and tied directly to the simulation output; no external LLM calls are required for the current implementation.

## Scoring and Evaluation

The 100‑point System Design Score consists of two primary dimensions:

- **Reliability (20 pts)** – Starts at 20 and applies a –4 penalty for each identified SPOF. A +4 bonus is granted for database read replicas, reflecting increased redundancy.
- **Performance (20 pts)** – Based on latency percentiles. Penalties are applied if the P95 latency exceeds the SLA target (200 ms) or if component utilization crosses defined bottleneck thresholds.

The overall score aggregates these dimensions and includes a cost‑adjusted factor. Scores are recomputed on every simulation run, ensuring consistency across the Canvas, Metrics dashboard, and AI Review.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python 3.11, Uvicorn, SQLAlchemy |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Authentication | JWT (OAuth2 password flow) |
| Simulation | Custom Python engine (`backend/app/engine/*`) |
| Testing | Pytest (backend), Next.js lint (frontend) |

## Project Structure

```text
.
├─ backend
│   ├─ app
│   │   ├─ api          # FastAPI route definitions
│   │   ├─ ai           # AI review generation
│   │   ├─ core         # Config, database, utilities
│   │   ├─ engine       # Simulation engine implementation
│   │   └─ main.py      # Application entry point
│   ├─ tests            # Pytest suite
│   └─ requirements.txt
├─ frontend
│   ├─ src
│   │   ├─ app
│   │   ├─ components   # Canvas, dashboard, AI review UI
│   │   ├─ lib          # API client wrapper
│   │   └─ store        # Zustand state management
│   ├─ public
│   └─ package.json
├─ docs
│   ├─ ai.md
│   ├─ api.md
│   ├─ architecture.md
│   ├─ database.md
│   ├─ deployment.md
│   ├─ simulation-engine.md
│   └─ testing.md
├─ .gitignore
└─ README.md
```

- **backend/** – FastAPI service, simulation core, and tests.
- **frontend/** – Next.js application providing the interactive UI.
- **docs/** – Markdown documentation covering architecture, API, simulation engine, deployment, and testing.

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Adeeb67/system-design-simulator.git
cd system-design-simulator
```

### 2. Backend setup

```bash
# Create a virtual environment (optional but recommended)
python -m venv .venv
source .venv/Scripts/activate  # Windows PowerShell

# Install dependencies
pip install -r backend/requirements.txt
```

### 3. Environment variables

Copy the example file and fill in values as needed:

```bash
copy backend\.env.example backend\.env
# Edit backend\.env – set SECRET_KEY and, for production, DATABASE_URL
```

### 4. Run the backend server

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The API will be available at `http://127.0.0.1:8000/api`.

### 5. Frontend setup

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
copy .env.example .env.local
# Edit .env.local – set NEXT_PUBLIC_API_BASE if you use a non‑default backend URL
```

### 6. Run the frontend development server

```bash
npm run dev
```

Open `http://localhost:3000` in a browser to access the Canvas.

## Environment Variables

- **backend/.env.example** – `SECRET_KEY`, `DATABASE_URL` (optional, defaults to SQLite), `CORS_ORIGINS`
- **frontend/.env.example** – `NEXT_PUBLIC_API_BASE` (backend base URL)

Never commit actual secret values; keep only the example files in the repository.

## Testing

### Backend tests

```bash
cd backend
pytest
```

All tests currently pass (20 tests).

### Frontend build & lint

```bash
cd frontend
npm run build   # Production build
npm run lint    # Linting with Next.js
```

The build completes without errors.

## Deployment

### Backend

- Deploy the FastAPI service on a platform such as Render or any container host.
- Provide a PostgreSQL connection string via `DATABASE_URL`.
- Configure `CORS_ORIGINS` to include the frontend URL (e.g., `https://your‑app.vercel.app`).
- Use the production command: `gunicorn -k uvicorn.workers.UvicornWorker app.main:app`.

### Frontend

- Deploy the Next.js application to Vercel (or any static hosting platform) using the generated `.next` output.
- Set the environment variable `NEXT_PUBLIC_API_BASE` to the deployed backend URL (e.g., `https://api.your‑app.com/api`).

### Database

- In production, use PostgreSQL. The application automatically falls back to the local SQLite file when `DATABASE_URL` is not set.

## Documentation

- **Architecture** – `docs/architecture.md`
- **Simulation Engine** – `docs/simulation-engine.md`
- **API Reference** – `docs/api.md`
- **Database Configuration** – `docs/database.md`
- **AI Review** – `docs/ai.md`
- **Testing Guide** – `docs/testing.md`
- **Deployment Guide** – `docs/deployment.md`

## Future Improvements

- Add Docker support for reproducible environment setup.
- Integrate a configurable LLM service for richer AI reviews.
- Implement CI/CD pipelines with automated testing and deployment.
- Expand the library of challenge scenarios for interview practice.
- Provide more granular cost modeling for additional cloud services.

## License

No license file is currently present in the repository. Licensing information has not been added.

## Author

Adeeb67 (GitHub: [Adeeb67](https://github.com/Adeeb67))
