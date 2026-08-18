# System Architecture & Technical Specifications

## Overview
The **AI System Design Simulator** is a full-stack platform for visually modeling, stress-testing, scoring, and evaluating distributed cloud architectures.

```
[ Next.js 14 Web UI ] <--- HTTP REST API ---> [ Python FastAPI Backend ]
  │ React Flow Canvas                            │ Auth (JWT) & SQLite/PostgreSQL
  │ Zustand State Store                          │ Graph Validator & SPOF Engine
  │ Recharts Visualizer                          │ Deterministic Time-Step Simulator
  └ Timeline & Scrubber Controls                 │ Transparent 100-Point Scoring Engine
                                                 └ AI Architectural Review Synthesizer
```

## Monorepo Layout
- `/frontend`: Next.js 14 (App Router), TypeScript, Tailwind CSS, `@xyflow/react`, Recharts, Zustand.
- `/backend`: Python FastAPI, Pydantic v2, SQLAlchemy 2.0, SQLite/PostgreSQL, Pytest.
- `/docs`: Complete technical documentation.
