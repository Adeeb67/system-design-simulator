from fastapi import APIRouter, HTTPException, Depends
from app.api.auth import get_current_user
from app.schemas.schemas import SimulationRequest, SimulationResponse, ArchitectureGraph
from app.engine.simulator import SimulatorEngine
from app.engine.graph import GraphAnalyzer
from app.models.models import User

router = APIRouter(prefix="/simulations", tags=["Simulation"])

@router.post("/run", response_model=SimulationResponse)
def run_simulation(req: SimulationRequest):
    try:
        engine = SimulatorEngine(
            graph=req.architecture,
            traffic_config=req.traffic,
            failures=req.failures
        )
        results = engine.run()
        return results
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Simulation failed: {str(e)}")

@router.post("/validate")
def validate_graph(graph: ArchitectureGraph, current_user: User = Depends(get_current_user)):
    analyzer = GraphAnalyzer(graph)
    warnings = analyzer.validate()
    spof_details = analyzer.find_spof_details()
    spofs = [item["node_id"] for item in spof_details]
    return {
        "valid": len(warnings) == 0,
        "warnings": warnings,
        "spof_node_ids": spofs,
        "spof_details": spof_details
    }
