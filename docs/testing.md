# Testing Strategy & Verification Guide

## Backend Pytest Suite
Run backend tests:
```bash
cd backend
python -m pytest tests/ -v
```

### Covered Test Cases
- `test_graph_validation`: Ensures empty graph and disconnected node warnings work.
- `test_spof_detection`: Verifies cut-vertex detection algorithm on DAG topologies.
- `test_deterministic_simulation`: Validates time-step loop, capacity saturation, queue depth buildup, and latency curve calculations.
- `test_root_endpoint`: Health check endpoint test.
- `test_auth_and_project_flow`: Registration, login JWT token generation, project creation, and simulation REST API execution.
