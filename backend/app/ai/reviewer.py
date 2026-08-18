import os
import json
from typing import Dict, Any
from app.schemas.schemas import AIReviewRequest, AIReviewResponse, SimulationResponse

def generate_ai_review(request: AIReviewRequest) -> AIReviewResponse:
    res = request.simulation_results
    graph = request.architecture

    total_reqs = res.total_requests
    err_pct = res.overall_error_rate_pct
    p95_lat = res.overall_p95_latency_ms
    score = res.score.total_score
    spofs = res.spof_node_ids
    cost = res.cost_estimate_monthly_usd

    # Find highest utilized compute/storage node from actual node performances
    highest_util_node = None
    highest_cpu = 0.0
    for np_item in (res.node_performances or []):
        if np_item.node_type != "client" and np_item.avg_cpu_util > highest_cpu:
            highest_cpu = np_item.avg_cpu_util
            highest_util_node = np_item

    highest_name = highest_util_node.node_name if highest_util_node else "None detected"

    overview = (
        f"The simulation evaluated {total_reqs:,.0f} total requests over a {res.duration_seconds}s timeline. "
        f"The architecture achieved an overall System Design Score of {score:.1f}/100 with an overall P95 latency of {p95_lat:.1f}ms "
        f"and an error rate of {err_pct:.2f}%. Estimated monthly cloud infrastructure cost is ${cost:,.2f}/month."
    )

    strengths = []
    if score >= 80:
        strengths.append("High architectural resilience and well-balanced resource capacity.")
    if err_pct < 1.0:
        strengths.append(f"Zero to minimal request drops under workload stress ({err_pct:.2f}% error rate).")
    if p95_lat < 100.0:
        strengths.append(f"Low response latency with P95 under 100ms ({p95_lat:.1f}ms).")
    if highest_cpu < 70.0 and highest_util_node:
        strengths.append(f"All components operating in healthy utilization range (peak utilization at '{highest_name}' is only {highest_cpu:.1f}%).")
    if any(n.type == "load_balancer" for n in graph.nodes):
        strengths.append("Effective traffic distribution via Load Balancing tier.")
    if any(n.type in ["redis", "memcached"] for n in graph.nodes):
        strengths.append("Caching layer actively offloads read pressure from primary database.")
    if not strengths:
        strengths.append("Modular component decomposition provides a foundation for scaling.")

    weaknesses = []
    if spofs:
        weaknesses.append(f"Architecture contains {len(spofs)} Single Point(s) of Failure (SPOF) which risk system-wide outage.")
    if err_pct > 5.0:
        weaknesses.append(f"High request rejection rate ({err_pct:.2f}%) during peak workload traffic.")

    # Threshold-based bottleneck evaluation:
    # <70% = healthy (no weakness), 70-85% = elevated, >85% = capacity bottleneck, >95% = severe saturation
    if highest_cpu > 95.0 and highest_util_node:
        weaknesses.append(f"Severe capacity saturation at '{highest_name}' ({highest_cpu:.1f}% utilization) causing request queueing and latency spikes.")
    elif highest_cpu > 85.0 and highest_util_node:
        weaknesses.append(f"Capacity bottleneck detected at '{highest_name}' ({highest_cpu:.1f}% utilization) limiting throughput headroom.")
    elif highest_cpu >= 70.0 and highest_util_node:
        weaknesses.append(f"Elevated utilization at '{highest_name}' ({highest_cpu:.1f}% utilization). Monitor under higher traffic scale.")

    if not any(n.type == "sql_db" for n in graph.nodes):
        weaknesses.append("Missing explicit database persistent storage layer.")
    if not weaknesses:
        weaknesses.append("Minor optimization opportunities exist in fine-tuning cache TTL and connection pool limits.")

    if highest_cpu >= 70.0 and highest_util_node:
        bottleneck_analysis = (
            f"The primary throughput bottleneck was identified at '{highest_name}' ({highest_cpu:.1f}% utilization). "
            + (res.bottleneck_explanation or "The component reached elevated CPU/queue utilization during peak load.")
        )
    else:
        bottleneck_analysis = (
            f"No critical capacity bottlenecks detected across infrastructure components. "
            f"All nodes operated below 70% resource utilization (peak utilization: '{highest_name}' at {highest_cpu:.1f}%)."
        )

    spof_details = res.spof_details or []

    reliability_risks = []
    if spof_details:
        for sd in spof_details:
            reliability_risks.append(f"SPOF Alert: {sd.get('reason')}")
    elif spofs:
        reliability_risks.append("Component failure at cut-vertex nodes will disrupt all downstream data flows.")
    
    if any(n.type == "sql_db" and (n.data.config or {}).get("replicas", 1) <= 1 for n in graph.nodes):
        reliability_risks.append("Primary database lacks automated failover or read replicas.")
    if not reliability_risks:
        reliability_risks.append("System demonstrates strong redundancy across tested failure scenarios.")

    scalability_risks = [
        "Monolithic compute instances may require manual horizontal scaling during unexpected traffic surges.",
        "Uncached database queries could saturate IOPS during sudden 10x traffic spikes."
    ]

    security_concerns = []
    if not any(n.type == "api_gateway" for n in graph.nodes):
        security_concerns.append("Lack of an API Gateway exposes microservices directly to public traffic without centralized WAF / rate limiting.")
    security_concerns.append("Ensure database endpoints are isolated in private subnets with strict security groups.")

    cost_optimization_tips = [
        f"Estimated monthly cost is ${cost:,.2f}/mo. Consider using spot instances or auto-scaling for off-peak hours.",
        "Implement aggressive cache hit rules to reduce database instance sizing needs."
    ]

    recommended_improvements = []
    if spofs:
        recommended_improvements.append("Introduce multi-instance redundancy or database read-replicas for single-point-of-failure components.")
    
    # Only recommend scaling out if utilization >= 85%
    if highest_cpu >= 85.0 and highest_util_node:
        recommended_improvements.append(f"Scale out instance count or increase CPU capacity for '{highest_name}' ({highest_cpu:.1f}% peak utilization).")

    if not any(n.type in ["redis", "cdn"] for n in graph.nodes):
        recommended_improvements.append("Add a Redis or CDN caching layer to intercept repetitive read requests.")
    if not any(n.type == "kafka" for n in graph.nodes):
        recommended_improvements.append("Introduce a Kafka / RabbitMQ message queue to buffer asynchronous write spikes.")

    return AIReviewResponse(
        overview=overview,
        strengths=strengths,
        weaknesses=weaknesses,
        bottleneck_analysis=bottleneck_analysis,
        reliability_risks=reliability_risks,
        scalability_risks=scalability_risks,
        security_concerns=security_concerns,
        cost_optimization_tips=cost_optimization_tips,
        recommended_improvements=recommended_improvements
    )
