# REST API Documentation

## Auth Endpoints
- `POST /api/auth/register`: Register user account with email and password.
- `POST /api/auth/login`: Authenticate and receive JWT bearer token.
- `GET /api/auth/me`: Get current authenticated user profile.

## Project Workspace Endpoints
- `GET /api/projects`: List projects owned by authenticated user.
- `POST /api/projects`: Save new project architecture definition.
- `GET /api/projects/{id}`: Fetch project details.
- `PUT /api/projects/{id}`: Update project title, description, or graph definition.
- `DELETE /api/projects/{id}`: Delete project.

## Simulation Endpoints
- `POST /api/simulations/run`: Run deterministic time-step simulation engine over architecture graph.
- `POST /api/simulations/validate`: Run graph validation checks and detect SPOFs.

## AI & Challenge Endpoints
- `POST /api/ai/review`: Generate AI architectural review based on simulation metrics.
- `GET /api/challenges`: Fetch catalog of system design challenges.
