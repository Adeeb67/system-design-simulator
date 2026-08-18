import uuid
import math
import numpy as np
from typing import List, Dict, Any, Tuple
from app.schemas.schemas import (
    ArchitectureGraph, TrafficModelConfig, FailureScenario,
    SimulationResponse, StepMetric, NodePerformance, CustomNode
)
from app.engine.components import get_node_config
from app.engine.traffic import generate_traffic_timeline
from app.engine.failure import FailureManager
from app.engine.graph import GraphAnalyzer
from app.engine.scorer import calculate_system_score
from app.engine.cost import estimate_cloud_cost

class SimulatorEngine:
    def __init__(self, graph: ArchitectureGraph, traffic_config: TrafficModelConfig, failures: List[FailureScenario]):
        self.graph = graph
        self.traffic_config = traffic_config
        self.failures = failures
        self.analyzer = GraphAnalyzer(graph)
        self.failure_manager = FailureManager(failures)

    def run(self) -> SimulationResponse:
        validation_warnings = self.analyzer.validate()
        spof_details = self.analyzer.find_spof_details()
        spofs = [item["node_id"] for item in spof_details]
        execution_order = self.analyzer.get_execution_order()

        traffic_timeline = generate_traffic_timeline(self.traffic_config)
        duration = len(traffic_timeline)

        nodes_by_id = {n.id: n for n in self.graph.nodes}
        nodes_config = {n.id: get_node_config(n.type, n.data.config) for n in self.graph.nodes}

        # Dynamic state per node
        node_queue_depth: Dict[str, float] = {n.id: 0.0 for n in self.graph.nodes}
        node_processed_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_dropped_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_latency_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_cpu_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_mem_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_max_queue_history: Dict[str, List[float]] = {n.id: [] for n in self.graph.nodes}
        node_statuses: Dict[str, str] = {n.id: "healthy" for n in self.graph.nodes}

        timeline_steps: List[StepMetric] = []
        total_requests_system = sum(traffic_timeline)
        total_processed_system = 0.0
        total_dropped_system = 0.0

        for t in range(duration):
            ingress_rps = traffic_timeline[t]
            active_failures = self.failure_manager.get_active_failures_at(t)
            step_scaling_events: List[str] = []

            # Node incoming traffic mapping for time t
            node_incoming: Dict[str, float] = {n.id: 0.0 for n in self.graph.nodes}

            # Assign ingress to client nodes
            clients = [n.id for n in self.graph.nodes if n.type == "client"]
            if clients:
                per_client_ingress = ingress_rps / len(clients)
                for cid in clients:
                    node_incoming[cid] = per_client_ingress
            else:
                # If no client node explicitly placed, assign to root nodes in execution order
                if execution_order:
                    node_incoming[execution_order[0]] = ingress_rps

            step_latency_samples = []

            # Traverse execution order
            for nid in execution_order:
                node = nodes_by_id.get(nid)
                if not node:
                    continue

                cfg = nodes_config[nid]
                inc_rps = node_incoming[nid]

                # Check failure state
                is_crashed = False
                extra_latency = 0.0
                degradation = 0.0

                if nid in active_failures:
                    for f in active_failures[nid]:
                        if f.failure_type == "crash":
                            is_crashed = True
                        elif f.failure_type == "latency_injection":
                            extra_latency += (f.extra_latency_ms or 100.0)
                        elif f.failure_type == "capacity_degradation":
                            degradation += (f.degradation_percent or 50.0)

                is_cache = node.type in ["redis", "cdn", "memcached"]
                cache_failure_mode = cfg.get("cache_failure_mode", "fail_closed")

                if is_crashed:
                    if is_cache and cache_failure_mode == "fail_open":
                        # Fail open: Bypass cache and send 100% traffic to downstream DB
                        processed = inc_rps
                        dropped = 0.0
                        node_queue_depth[nid] = 0.0
                        lat = cfg.get("base_latency_ms", 2.0) + 15.0  # Timeout & bypass penalty
                        cpu = 0.0
                        mem = 0.0
                        node_statuses[nid] = "failed"
                    else:
                        # Fail closed: Drop all requests at cache with timeout
                        processed = 0.0
                        dropped = inc_rps + node_queue_depth[nid]
                        node_queue_depth[nid] = 0.0
                        lat = 5000.0  # Timeout latency
                        cpu = 0.0
                        mem = 0.0
                        node_statuses[nid] = "failed"
                else:
                    # Calculate effective max capacity
                    base_max_rps = cfg.get("max_rps", 1000.0)
                    if node.type == "app_server":
                        instances = cfg.get("instances", 1)
                        if cfg.get("autoscaling", False) and inc_rps > (base_max_rps * instances * 0.8):
                            target_instances = math.ceil(inc_rps / (cfg.get("max_rps_per_instance", 1000.0) * 0.70))
                            max_inst = cfg.get("max_instances", 15)
                            new_instances = min(max_inst, max(instances + 1, target_instances))
                            if new_instances > instances:
                                step_scaling_events.append(f"Autoscaling triggered on '{node.data.label}': scaled from {instances} to {new_instances} instances")
                                instances = new_instances
                                cfg["instances"] = instances
                        base_max_rps = cfg.get("max_rps_per_instance", 1000.0) * instances
                    elif node.type == "sql_db":
                        replicas = cfg.get("replicas", 1)
                        base_max_rps = cfg.get("read_capacity_rps", 5000.0) * (1 + replicas * 0.5)

                    max_cap = max(1.0, base_max_rps * (1.0 - min(0.99, degradation / 100.0)))
                    
                    # Queue management & Processing
                    total_work = inc_rps + node_queue_depth[nid]
                    processed = min(total_work, max_cap)
                    excess = total_work - processed

                    max_q_cap = cfg.get("max_queue_capacity", 5000)
                    if excess > 0:
                        node_queue_depth[nid] = min(max_q_cap, excess)
                        dropped = max(0.0, excess - max_q_cap)
                    else:
                        node_queue_depth[nid] = 0.0
                        dropped = 0.0

                    instances_count = 1.0
                    if node.type == "app_server":
                        instances_count = float(max(1, cfg.get("instances", 1)))
                    elif node.type in ["sql_db", "nosql_db"]:
                        instances_count = float(max(1, cfg.get("replicas", 1)))

                    saturation = inc_rps / max_cap
                    base_lat = cfg.get("base_latency_ms", 10.0) + extra_latency

                    # Queueing model latency expansion curve (M/M/c multi-instance queuing model)
                    if saturation < 0.95:
                        queue_factor = (0.8 / math.sqrt(instances_count)) * (saturation / max(0.01, 1.0 - saturation))**1.4
                        lat = base_lat * (1.0 + queue_factor)
                    else:
                        lat = base_lat * (8.0 / math.sqrt(instances_count)) + (node_queue_depth[nid] * 0.05 / instances_count)

                    cpu = min(100.0, saturation * 95.0)
                    mem = min(100.0, 15.0 + saturation * 75.0)

                    # Update status
                    if saturation >= 0.95 or cpu >= 95.0 or dropped > 0:
                        node_statuses[nid] = "overloaded"
                    elif saturation >= 0.75 or cpu >= 75.0:
                        node_statuses[nid] = "warning"
                    else:
                        node_statuses[nid] = "healthy"

                # Forward processed traffic to downstream targets
                downstreams = self.analyzer.adj_out[nid]
                if downstreams:
                    outbound_rps = processed
                    # Check cache hit/miss split
                    if is_cache:
                        if is_crashed and cache_failure_mode == "fail_open":
                            outbound_rps = processed  # 100% bypass traffic reaches downstream DB
                        else:
                            hit_ratio = cfg.get("hit_ratio", 0.8)
                            outbound_rps = processed * (1.0 - hit_ratio)  # Only miss traffic reaches downstream DB

                    per_downstream = outbound_rps / len(downstreams)
                    for dst in downstreams:
                        node_incoming[dst] += per_downstream

                # Save history
                node_processed_history[nid].append(processed)
                node_dropped_history[nid].append(dropped)
                node_latency_history[nid].append(lat)
                node_cpu_history[nid].append(cpu)
                node_mem_history[nid].append(mem)
                node_max_queue_history[nid].append(node_queue_depth[nid])

                step_latency_samples.append(lat)

            # Step metrics
            step_processed = sum(node_processed_history[n.id][-1] for n in self.graph.nodes if n.type != "client")
            step_dropped = sum(node_dropped_history[n.id][-1] for n in self.graph.nodes)

            total_processed_system += step_processed
            total_dropped_system += step_dropped

            avg_step_lat = float(np.mean(step_latency_samples)) if step_latency_samples else 10.0
            p50_step_lat = float(np.percentile(step_latency_samples, 50)) if step_latency_samples else avg_step_lat
            p95_step_lat = float(np.percentile(step_latency_samples, 95)) if step_latency_samples else avg_step_lat * 1.5
            p99_step_lat = float(np.percentile(step_latency_samples, 99)) if step_latency_samples else avg_step_lat * 2.0
            step_err_pct = (step_dropped / max(1.0, ingress_rps)) * 100.0

            timeline_steps.append(StepMetric(
                time=t,
                incoming_rps=ingress_rps,
                processed_rps=step_processed,
                dropped_rps=step_dropped,
                avg_latency_ms=round(avg_step_lat, 2),
                p50_latency_ms=round(p50_step_lat, 2),
                p95_latency_ms=round(p95_step_lat, 2),
                p99_latency_ms=round(p99_step_lat, 2),
                error_rate_pct=round(step_err_pct, 2),
                active_nodes_count=len(self.graph.nodes),
                scaling_events=step_scaling_events
            ))

        # Node performance summaries
        node_performances: List[NodePerformance] = []
        bottleneck_node_id = None
        highest_cpu = -1.0
        highest_cpu_node_id = None

        for n in self.graph.nodes:
            avg_cpu = float(np.mean(node_cpu_history[n.id])) if node_cpu_history[n.id] else 0.0
            avg_mem = float(np.mean(node_mem_history[n.id])) if node_mem_history[n.id] else 0.0
            max_q = float(np.max(node_max_queue_history[n.id])) if node_max_queue_history[n.id] else 0.0
            tot_proc = float(np.sum(node_processed_history[n.id]))
            tot_drop = float(np.sum(node_dropped_history[n.id]))

            if avg_cpu > highest_cpu and n.type != "client":
                highest_cpu = avg_cpu
                highest_cpu_node_id = n.id

            is_spof = n.id in spofs

            node_performances.append(NodePerformance(
                node_id=n.id,
                node_name=n.data.label,
                node_type=n.type,
                avg_cpu_util=round(avg_cpu, 1),
                avg_mem_util=round(avg_mem, 1),
                max_queue_depth=round(max_q, 1),
                processed_total=round(tot_proc, 1),
                dropped_total=round(tot_drop, 1),
                is_bottleneck=False,
                is_spof=is_spof,
                status=node_statuses[n.id]
            ))

        # Tag bottleneck node only if utilization >= 70.0% (healthy capacity threshold)
        bottleneck_explanation = None
        if highest_cpu >= 70.0 and highest_cpu_node_id:
            bottleneck_node_id = highest_cpu_node_id
            for np_item in node_performances:
                if np_item.node_id == bottleneck_node_id:
                    np_item.is_bottleneck = True
                    bottleneck_explanation = f"Component '{np_item.node_name}' reached elevated utilization ({np_item.avg_cpu_util}%) under traffic peak."

        # Overall summary stats
        all_lats = [s.avg_latency_ms for s in timeline_steps]
        overall_avg_lat = float(np.mean(all_lats)) if all_lats else 15.0
        overall_p50_lat = float(np.percentile(all_lats, 50)) if all_lats else overall_avg_lat
        overall_p95_lat = float(np.percentile(all_lats, 95)) if all_lats else overall_avg_lat * 1.5
        overall_p99_lat = float(np.percentile(all_lats, 99)) if all_lats else overall_avg_lat * 2.2
        overall_err_pct = (total_dropped_system / max(1.0, total_requests_system)) * 100.0

        # Score & Cost calculation
        score_breakdown = calculate_system_score(self.graph, node_performances, overall_err_pct, overall_p95_lat, spofs)
        monthly_cost = estimate_cloud_cost(self.graph, nodes_config)

        return SimulationResponse(
            simulation_id=str(uuid.uuid4())[:8],
            duration_seconds=duration,
            total_requests=round(total_requests_system, 1),
            successful_requests=round(max(0.0, total_requests_system - total_dropped_system), 1),
            failed_requests=round(total_dropped_system, 1),
            overall_error_rate_pct=round(overall_err_pct, 2),
            overall_avg_latency_ms=round(overall_avg_lat, 2),
            overall_p50_latency_ms=round(overall_p50_lat, 2),
            overall_p95_latency_ms=round(overall_p95_lat, 2),
            overall_p99_latency_ms=round(overall_p99_lat, 2),
            timeline=timeline_steps,
            node_performances=node_performances,
            bottleneck_node_id=bottleneck_node_id,
            bottleneck_explanation=bottleneck_explanation,
            spof_node_ids=spofs,
            spof_details=spof_details,
            validation_warnings=validation_warnings,
            score=score_breakdown,
            cost_estimate_monthly_usd=round(monthly_cost, 2)
        )
