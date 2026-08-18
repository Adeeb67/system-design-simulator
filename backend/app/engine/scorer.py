from typing import List
from app.schemas.schemas import ArchitectureGraph, NodePerformance, CategoryScore, ScoreBreakdown

def calculate_system_score(
    graph: ArchitectureGraph,
    node_performances: List[NodePerformance],
    error_rate_pct: float,
    p95_latency_ms: float,
    spofs: List[str]
) -> ScoreBreakdown:
    nodes = graph.nodes
    has_lb = any(n.type == "load_balancer" for n in nodes)
    has_cache = any(n.type in ["redis", "memcached", "cdn"] for n in nodes)
    has_queue = any(n.type == "kafka" for n in nodes)
    has_db_replicas = any((n.type == "sql_db" and (n.data.config or {}).get("replicas", 1) > 1) for n in nodes)
    has_autoscaling = any((n.type == "app_server" and (n.data.config or {}).get("autoscaling", False)) for n in nodes)
    has_api_gw = any(n.type == "api_gateway" for n in nodes)
    has_obs = any(n.type == "observability" for n in nodes)

    # 1. Scalability (0 - 20)
    scalability_score = 10.0
    sc_details = []
    if has_lb:
        scalability_score += 4.0
        sc_details.append("+4: Load Balancer enables horizontal scaling.")
    if has_autoscaling:
        scalability_score += 3.0
        sc_details.append("+3: Application Server Autoscaling enabled.")
    if has_cache:
        scalability_score += 3.0
        sc_details.append("+3: Caching layer reduces DB load.")
    scalability_score = min(20.0, scalability_score)

    # 2. Reliability (0 - 20)
    reliability_score = 20.0
    rel_details = []
    unique_spofs = list(dict.fromkeys(spofs))
    if unique_spofs:
        penalty = len(unique_spofs) * 4.0
        reliability_score -= penalty
        rel_details.append(f"-{penalty:.0f}: Detected {len(unique_spofs)} Single Point(s) of Failure.")
    if has_db_replicas:
        rel_details.append("+4: DB Read Replicas enhance redundancy.")
    else:
        reliability_score -= 3.0
        rel_details.append("-3: Missing Database Replicas.")
    if error_rate_pct > 5.0:
        penalty = min(8.0, error_rate_pct * 0.5)
        reliability_score -= penalty
        rel_details.append(f"-{penalty:.1f}: Error rate exceeded target threshold ({error_rate_pct:.1f}%).")
    reliability_score = max(0.0, min(20.0, reliability_score))

    # 3. Performance (0 - 20)
    performance_score = 20.0
    perf_details = []
    if p95_latency_ms > 200.0:
        penalty = min(12.0, (p95_latency_ms - 200.0) / 50.0)
        performance_score -= penalty
        perf_details.append(f"-{penalty:.1f}: P95 Latency high ({p95_latency_ms:.1f}ms).")
    else:
        perf_details.append(f"+20: Excellent low latency (P95 = {p95_latency_ms:.1f}ms).")
    performance_score = max(0.0, min(20.0, performance_score))

    # 4. Cost Efficiency (0 - 15)
    cost_score = 12.0
    cost_details = []
    # Penalize extreme over-provisioning or wasteful idle node counts
    total_app_instances = sum((n.data.config or {}).get("instances", 1) for n in nodes if n.type == "app_server")
    if total_app_instances > 20 and error_rate_pct == 0:
        cost_score -= 3.0
        cost_details.append("-3: Potentially over-provisioned instance count.")
    else:
        cost_score += 3.0
        cost_details.append("+3: Balanced resource allocation.")
    cost_score = max(0.0, min(15.0, cost_score))

    # 5. Security (0 - 15)
    security_score = 8.0
    sec_details = []
    if has_api_gw:
        security_score += 4.0
        sec_details.append("+4: API Gateway provides central rate-limiting & auth enforcement.")
    direct_db_clients = any(
        (n.type == "client" and any(edge_dst_type == "sql_db" for edge_dst_type in [n.type]))
        for n in nodes
    )
    if not direct_db_clients:
        security_score += 3.0
        sec_details.append("+3: Database is protected behind application tier.")
    security_score = max(0.0, min(15.0, security_score))

    # 6. Architecture Quality (0 - 10)
    quality_score = 5.0
    qual_details = []
    if has_queue:
        quality_score += 3.0
        qual_details.append("+3: Message Queue provides asynchronous decoupling.")
    if has_obs:
        quality_score += 2.0
        qual_details.append("+2: Observability logging & telemetry service included.")
    quality_score = max(0.0, min(10.0, quality_score))

    total = scalability_score + reliability_score + performance_score + cost_score + security_score + quality_score

    return ScoreBreakdown(
        total_score=round(total, 1),
        scalability=CategoryScore(score=round(scalability_score, 1), max_score=20.0, details=sc_details),
        reliability=CategoryScore(score=round(reliability_score, 1), max_score=20.0, details=rel_details),
        performance=CategoryScore(score=round(performance_score, 1), max_score=20.0, details=perf_details),
        cost_efficiency=CategoryScore(score=round(cost_score, 1), max_score=15.0, details=cost_details),
        security=CategoryScore(score=round(security_score, 1), max_score=15.0, details=sec_details),
        architecture_quality=CategoryScore(score=round(quality_score, 1), max_score=10.0, details=qual_details)
    )
