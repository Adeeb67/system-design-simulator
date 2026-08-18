import pytest
from typing import List
from app.schemas.schemas import ArchitectureGraph, CustomNode, CustomEdge, NodeData, TrafficModelConfig, FailureScenario
from app.engine.simulator import SimulatorEngine

def build_demo_architecture(app_instances: int = 3, autoscaling: bool = False, hit_ratio: float = 0.85, db_replicas: int = 2) -> ArchitectureGraph:
    """
    Demo Scenario Architecture:
    Client -> CDN -> LB -> App Servers -> Redis -> PostgreSQL (with Replicas)
    """
    nodes = [
        CustomNode(id="c1", type="client", position={"x": 0, "y": 100}, data=NodeData(label="Web Client", type="client", config={"max_rps": 200000.0})),
        CustomNode(id="cdn1", type="cdn", position={"x": 150, "y": 100}, data=NodeData(label="Cloudflare CDN", type="cdn", config={"hit_ratio": 0.50, "max_rps": 150000.0})),
        CustomNode(id="lb1", type="load_balancer", position={"x": 300, "y": 100}, data=NodeData(label="API Load Balancer", type="load_balancer", config={"max_rps": 150000.0})),
        CustomNode(id="app1", type="app_server", position={"x": 500, "y": 100}, data=NodeData(label="App Server Cluster", type="app_server", config={"instances": app_instances, "max_rps_per_instance": 10000.0, "autoscaling": autoscaling})),
        CustomNode(id="redis1", type="redis", position={"x": 700, "y": 0}, data=NodeData(label="Redis Cache", type="redis", config={"hit_ratio": hit_ratio, "max_rps": 50000.0})),
        CustomNode(id="db1", type="sql_db", position={"x": 700, "y": 200}, data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"read_capacity_rps": 5000.0, "replicas": db_replicas})),
    ]

    edges = [
        CustomEdge(id="e1", source="c1", target="cdn1"),
        CustomEdge(id="e2", source="cdn1", target="lb1"),
        CustomEdge(id="e3", source="lb1", target="app1"),
        CustomEdge(id="e4", source="app1", target="redis1"),
        CustomEdge(id="e5", source="redis1", target="db1"),
    ]

    return ArchitectureGraph(nodes=nodes, edges=edges)

def run_sim(graph: ArchitectureGraph, base_rps: float = 15000.0, failures: List[FailureScenario] = None, duration: int = 40):
    traffic = TrafficModelConfig(pattern="constant", base_rps=base_rps, peak_rps=base_rps, duration_seconds=duration)
    engine = SimulatorEngine(graph, traffic, failures or [])
    return engine.run()

# TEST 1: App Server instances 3 -> 5
def test_1_app_server_capacity_3_to_5():
    # 15,000 RPS traffic entering CDN (50% hit ratio -> 7,500 RPS reaches App Server pool)
    # App server with max 2,000 RPS per instance:
    # 3 instances = 6,000 RPS capacity (< 7,500 RPS -> overload & drops)
    # 5 instances = 10,000 RPS capacity (> 7,500 RPS -> zero drops)
    graph_3 = build_demo_architecture(app_instances=3)
    for n in graph_3.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 2000.0

    graph_5 = build_demo_architecture(app_instances=5)
    for n in graph_5.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 2000.0

    res_3 = run_sim(graph_3, base_rps=15000.0)
    res_5 = run_sim(graph_5, base_rps=15000.0)

    assert res_3.overall_error_rate_pct > 0.0
    assert res_5.overall_error_rate_pct == 0.0
    assert res_5.overall_p95_latency_ms < res_3.overall_p95_latency_ms
    assert res_5.score.total_score > res_3.score.total_score

# TEST 2: 15,000 RPS exceeds available capacity
def test_2_traffic_spike_exceeds_capacity():
    # Single App Server with 5,000 RPS capacity receiving 15,000 RPS
    graph = build_demo_architecture(app_instances=1)
    for n in graph.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 5000.0

    res = run_sim(graph, base_rps=15000.0)
    app_perf = next(np for np in res.node_performances if np.node_id == "app1")

    assert app_perf.avg_cpu_util == 100.0
    assert app_perf.status == "overloaded"
    assert res.overall_error_rate_pct > 0.0

# TEST 3: Add enough capacity
def test_3_add_capacity_reduces_errors():
    graph_small = build_demo_architecture(app_instances=1)
    for n in graph_small.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 5000.0

    graph_large = build_demo_architecture(app_instances=3)
    for n in graph_large.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 5000.0

    res_small = run_sim(graph_small, base_rps=15000.0)
    res_large = run_sim(graph_large, base_rps=15000.0)

    assert res_small.overall_error_rate_pct > res_large.overall_error_rate_pct
    assert res_large.overall_error_rate_pct == 0.0

# TEST 4: Crash App Server at t=15s for 20s (verifying failure & recovery)
def test_4_chaos_failure_and_recovery():
    graph = build_demo_architecture(app_instances=3)
    failures = [FailureScenario(node_id="app1", failure_type="crash", start_time=15, duration=20)]
    res = run_sim(graph, base_rps=10000.0, failures=failures, duration=45)

    # During t=15..34 (failure window), step metrics should have dropped RPS > 0
    failure_steps = [s for s in res.timeline if 15 <= s.time < 35]
    assert all(s.dropped_rps > 0 for s in failure_steps)

    # After t=35 (recovery window), dropped RPS should return to 0
    recovery_steps = [s for s in res.timeline if s.time >= 35]
    assert all(s.dropped_rps == 0 for s in recovery_steps)

# TEST 5: SPOF redundancy logic
def test_5_spof_redundancy_logic():
    # Single instance App Server without autoscaling is a SPOF
    graph_single = build_demo_architecture(app_instances=1, autoscaling=False)
    res_single = run_sim(graph_single)
    assert "app1" in res_single.spof_node_ids
    assert len(res_single.spof_details) > 0

    # Multi-instance App Server cluster (instances=3) is NOT a SPOF
    graph_multi = build_demo_architecture(app_instances=3, autoscaling=False)
    res_multi = run_sim(graph_multi)
    assert "app1" not in res_multi.spof_node_ids

# TEST 6: Redis cache hit rate reduces DB load
def test_6_redis_hit_rate_reduces_db_load():
    graph_low_hit = build_demo_architecture(hit_ratio=0.20)
    graph_high_hit = build_demo_architecture(hit_ratio=0.90)

    res_low = run_sim(graph_low_hit, base_rps=10000.0)
    res_high = run_sim(graph_high_hit, base_rps=10000.0)

    db_low = next(np for np in res_low.node_performances if np.node_id == "db1")
    db_high = next(np for np in res_high.node_performances if np.node_id == "db1")

    assert db_high.avg_cpu_util < db_low.avg_cpu_util

# TEST 7: PostgreSQL replicas improve read capacity
def test_7_postgres_replicas_improve_read_capacity():
    graph_1_replica = build_demo_architecture(db_replicas=1)
    graph_4_replicas = build_demo_architecture(db_replicas=4)

    res_1 = run_sim(graph_1_replica, base_rps=10000.0)
    res_4 = run_sim(graph_4_replicas, base_rps=10000.0)

    db_1 = next(np for np in res_1.node_performances if np.node_id == "db1")
    db_4 = next(np for np in res_4.node_performances if np.node_id == "db1")

    assert db_4.avg_cpu_util < db_1.avg_cpu_util

# TEST 8: Two snapshots produce mathematically distinct simulation metrics
def test_8_what_if_comparison_metrics():
    graph_snap_a = build_demo_architecture(app_instances=2)
    for n in graph_snap_a.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 3000.0

    graph_snap_b = build_demo_architecture(app_instances=5)
    for n in graph_snap_b.nodes:
        if n.id == "app1":
            n.data.config["max_rps_per_instance"] = 3000.0

    res_a = run_sim(graph_snap_a, base_rps=15000.0)
    res_b = run_sim(graph_snap_b, base_rps=15000.0)

    assert res_a.score.total_score != res_b.score.total_score
    assert res_a.overall_error_rate_pct != res_b.overall_error_rate_pct
    assert res_a.overall_p95_latency_ms != res_b.overall_p95_latency_ms
