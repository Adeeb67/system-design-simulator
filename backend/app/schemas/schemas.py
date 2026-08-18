from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Dict, Any, Optional
from datetime import datetime
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# --- Architecture Schemas ---
class NodeData(BaseModel):
    label: str
    type: str  # client, load_balancer, app_server, redis, db, kafka, etc.
    config: Dict[str, Any] = Field(default_factory=dict)

class CustomNode(BaseModel):
    id: str
    type: str
    position: Dict[str, float]
    data: NodeData

class CustomEdge(BaseModel):
    id: str
    source: str
    target: str
    label: Optional[str] = None
    data: Optional[Dict[str, Any]] = None

class ArchitectureGraph(BaseModel):
    nodes: List[CustomNode] = Field(default_factory=list)
    edges: List[CustomEdge] = Field(default_factory=list)

# --- Project Schemas ---
class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    architecture_json: ArchitectureGraph

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    architecture_json: Optional[ArchitectureGraph] = None

class ProjectResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: Optional[str]
    architecture_json: ArchitectureGraph
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

# --- Simulation Schemas ---
class TrafficModelConfig(BaseModel):
    pattern: str = "constant"  # constant, ramp, spike, wave, custom
    base_rps: float = 1000.0
    peak_rps: float = 10000.0
    duration_seconds: int = 60
    ramp_duration_seconds: Optional[int] = 20
    spike_start_second: Optional[int] = 20
    spike_duration_seconds: Optional[int] = 10

class FailureScenario(BaseModel):
    node_id: str
    failure_type: str  # crash, latency_injection, network_partition, capacity_degradation
    start_time: int = 15
    duration: int = 30
    extra_latency_ms: Optional[float] = 200.0
    degradation_percent: Optional[float] = 50.0

class SimulationRequest(BaseModel):
    architecture: ArchitectureGraph
    traffic: TrafficModelConfig
    failures: List[FailureScenario] = Field(default_factory=list)

class StepMetric(BaseModel):
    time: int
    incoming_rps: float
    processed_rps: float
    dropped_rps: float
    avg_latency_ms: float
    p50_latency_ms: float = 10.0
    p95_latency_ms: float
    p99_latency_ms: float
    error_rate_pct: float
    active_nodes_count: int
    scaling_events: List[str] = Field(default_factory=list)

class NodePerformance(BaseModel):
    node_id: str
    node_name: str
    node_type: str
    avg_cpu_util: float
    avg_mem_util: float
    max_queue_depth: float
    processed_total: float
    dropped_total: float
    is_bottleneck: bool = False
    is_spof: bool = False
    status: str  # healthy, warning, overloaded, failed

class CategoryScore(BaseModel):
    score: float
    max_score: float
    details: List[str]

class ScoreBreakdown(BaseModel):
    total_score: float
    scalability: CategoryScore
    reliability: CategoryScore
    performance: CategoryScore
    cost_efficiency: CategoryScore
    security: CategoryScore
    architecture_quality: CategoryScore

class SimulationResponse(BaseModel):
    simulation_id: str
    duration_seconds: int
    total_requests: float
    successful_requests: float
    failed_requests: float
    overall_error_rate_pct: float
    overall_avg_latency_ms: float
    overall_p50_latency_ms: float = 10.0
    overall_p95_latency_ms: float
    overall_p99_latency_ms: float
    timeline: List[StepMetric]
    node_performances: List[NodePerformance]
    bottleneck_node_id: Optional[str] = None
    bottleneck_explanation: Optional[str] = None
    spof_node_ids: List[str] = Field(default_factory=list)
    spof_details: List[Dict[str, Any]] = Field(default_factory=list)
    validation_warnings: List[str] = Field(default_factory=list)
    score: ScoreBreakdown
    cost_estimate_monthly_usd: float

class AIReviewRequest(BaseModel):
    architecture: ArchitectureGraph
    simulation_results: SimulationResponse

class AIReviewResponse(BaseModel):
    overview: str
    strengths: List[str]
    weaknesses: List[str]
    bottleneck_analysis: str
    reliability_risks: List[str]
    scalability_risks: List[str]
    security_concerns: List[str]
    cost_optimization_tips: List[str]
    recommended_improvements: List[str]
