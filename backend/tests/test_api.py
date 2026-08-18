from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"

def test_auth_and_project_flow():
    # 1. Register User
    reg_res = client.post("/api/auth/register", json={
        "email": "engineer@simulator.io",
        "password": "securepassword123",
        "full_name": "Lead Architect"
    })
    assert reg_res.status_code in [200, 400]  # 400 if already exists

    # 2. Login User
    login_res = client.post("/api/auth/login", json={
        "email": "engineer@simulator.io",
        "password": "securepassword123"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create Project
    proj_res = client.post("/api/projects", json={
        "title": "Netflix Streaming Architecture",
        "description": "High throughput microservices setup",
        "architecture_json": {
            "nodes": [
                {"id": "c1", "type": "client", "position": {"x": 0, "y": 0}, "data": {"label": "Client", "type": "client"}},
                {"id": "app1", "type": "app_server", "position": {"x": 100, "y": 0}, "data": {"label": "API", "type": "app_server"}}
            ],
            "edges": [
                {"id": "e1", "source": "c1", "target": "app1"}
            ]
        }
    }, headers=headers)
    assert proj_res.status_code == 200
    proj_id = proj_res.json()["id"]

    # 4. Fetch Projects
    list_res = client.get("/api/projects", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # 5. Run Simulation API
    sim_res = client.post("/api/simulations/run", json={
        "architecture": {
            "nodes": [
                {"id": "c1", "type": "client", "position": {"x": 0, "y": 0}, "data": {"label": "Client", "type": "client"}},
                {"id": "lb1", "type": "load_balancer", "position": {"x": 150, "y": 0}, "data": {"label": "LB", "type": "load_balancer"}},
                {"id": "app1", "type": "app_server", "position": {"x": 300, "y": 0}, "data": {"label": "App", "type": "app_server"}},
                {"id": "db1", "type": "sql_db", "position": {"x": 450, "y": 0}, "data": {"label": "Postgres", "type": "sql_db"}}
            ],
            "edges": [
                {"id": "e1", "source": "c1", "target": "lb1"},
                {"id": "e2", "source": "lb1", "target": "app1"},
                {"id": "e3", "source": "app1", "target": "db1"}
            ]
        },
        "traffic": {
            "pattern": "ramp",
            "base_rps": 1000.0,
            "peak_rps": 5000.0,
            "duration_seconds": 15
        },
        "failures": []
    })
    assert sim_res.status_code == 200
    sim_data = sim_res.json()
    assert sim_data["score"]["total_score"] > 0
    assert len(sim_data["timeline"]) == 15
