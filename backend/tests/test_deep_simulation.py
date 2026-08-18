import pytest
from typing import Dict, List, Any
from app.schemas.schemas import ArchitectureGraph, CustomNode, CustomEdge, NodeData, TrafficModelConfig, FailureScenario
from app.engine.simulator import SimulatorEngine

def build_benchmark_architecture() -> ArchitectureGraph:
    """
    Client -> Load Balancer -> 3 Application Servers -> Redis -> PostgreSQL
    """
    nodes = [
        CustomNode(
            id="c1",
            type="client",
            position={"x": 0, "y": 100},
            data=NodeData(label="Web Clients", type="client", config={"max_rps": 200000.0})
        ),
        CustomNode(
            id="lb1",
            type="load_balancer",
            position={"x": 150, "y": 100},
            data=NodeData(label="Nginx LB", type="load_balancer", config={"max_rps": 150000.0, "base_latency_ms": 2.0})
        ),
        CustomNode(
            id="app1",
            type="app_server",
            position={"x": 350, "y": 0},
            data=NodeData(label="App Server 1", type="app_server", config={"instances": 1, "max_rps_per_instance": 10000.0, "base_latency_ms": 15.0, "autoscaling": False})
        ),
        CustomNode(
            id="app2",
            type="app_server",
            position={"x": 350, "y": 100},
            data=NodeData(label="App Server 2", type="app_server", config={"instances": 1, "max_rps_per_instance": 10000.0, "base_latency_ms": 15.0, "autoscaling": False})
        ),
        CustomNode(
            id="app3",
            type="app_server",
            position={"x": 350, "y": 200},
            data=NodeData(label="App Server 3", type="app_server", config={"instances": 1, "max_rps_per_instance": 10000.0, "base_latency_ms": 15.0, "autoscaling": False})
        ),
        CustomNode(
            id="redis1",
            type="redis",
            position={"x": 550, "y": 100},
            data=NodeData(label="Redis Cluster", type="redis", config={"max_rps": 50000.0, "hit_ratio": 0.85, "base_latency_ms": 2.0})
        ),
        CustomNode(
            id="db1",
            type="sql_db",
            position={"x": 750, "y": 100},
            data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"read_capacity_rps": 10000.0, "replicas": 2, "base_read_latency_ms": 10.0})
        ),
    ]

    edges = [
        CustomEdge(id="e1", source="c1", target="lb1"),
        CustomEdge(id="e2", source="lb1", target="app1"),
        CustomEdge(id="e3", source="lb1", target="app2"),
        CustomEdge(id="e4", source="lb1", target="app3"),
        CustomEdge(id="e5", source="app1", target="redis1"),
        CustomEdge(id="e6", source="app2", target="redis1"),
        CustomEdge(id="e7", source="app3", target="redis1"),
        CustomEdge(id="e8", source="redis1", target="db1"),
    ]

    return ArchitectureGraph(nodes=nodes, edges=edges)

def run_single_simulation(rps: float, failures: List[FailureScenario] = None, duration: int = 10):
    graph = build_benchmark_architecture()
    traffic = TrafficModelConfig(pattern="constant", base_rps=rps, peak_rps=rps, duration_seconds=duration)
    engine = SimulatorEngine(graph, traffic, failures or [])
    res = engine.run()
    return res

def test_simulation_workloads():
    print("\n" + "="*80)
    print("DETERMINISTIC WORKLOAD BENCHMARK (Client -> LB -> 3 Apps -> Redis -> Postgres)")
    print("="*80)
    
    workloads = [1000, 10000, 50000, 100000]
    results = []

    for rps in workloads:
        res = run_single_simulation(float(rps))
        results.append((rps, res))
        print(f"\n--- Workload: {rps:,} RPS ---")
        print(f"Total Requests Sent: {res.total_requests:,.0f}")
        print(f"Successful Requests: {res.successful_requests:,.0f}")
        print(f"Failed Requests:     {res.failed_requests:,.0f} ({res.overall_error_rate_pct:.2f}%)")
        print(f"Overall Avg Latency: {res.overall_avg_latency_ms:.2f} ms")
        print(f"Overall P95 Latency: {res.overall_p95_latency_ms:.2f} ms")
        print(f"Overall P99 Latency: {res.overall_p99_latency_ms:.2f} ms")
        print(f"System Score:        {res.score.total_score} / 100")
        print(f"Bottleneck Node:     {res.bottleneck_node_id}")
        
        print("Per-Node Performance:")
        print(f"  {'Node ID':<10} {'Node Name':<20} {'CPU %':<10} {'Mem %':<10} {'Max Queue':<12} {'Status':<12}")
        for np in res.node_performances:
            print(f"  {np.node_id:<10} {np.node_name:<20} {np.avg_cpu_util:<10.1f} {np.avg_mem_util:<10.1f} {np.max_queue_depth:<12.1f} {np.status:<12}")

    # Deterministic sanity checks across scale
    res_1k = results[0][1]
    res_10k = results[1][1]
    res_50k = results[2][1]
    res_100k = results[3][1]

    # 1. Throughput & Error Rate scaling
    assert res_1k.overall_error_rate_pct == 0.0
    assert res_10k.overall_error_rate_pct == 0.0
    # At 50k and 100k, 3 apps (capacity 30k total) will saturate and overflow queue
    assert res_50k.overall_error_rate_pct > 0.0
    assert res_100k.overall_error_rate_pct >= res_50k.overall_error_rate_pct

    # 2. Latency scaling under congestion
    assert res_10k.overall_avg_latency_ms >= res_1k.overall_avg_latency_ms
    assert res_50k.overall_avg_latency_ms > res_10k.overall_avg_latency_ms

def test_simulation_failure_scenarios():
    print("\n" + "="*80)
    print("FAILURE SCENARIOS BENCHMARK (Base Traffic = 10,000 RPS)")
    print("="*80)

    base_rps = 10000.0

    # Scenario 0: Baseline (No Failures)
    res_base = run_single_simulation(base_rps)
    print(f"\n[Baseline 10k RPS] Error Rate: {res_base.overall_error_rate_pct:.2f}%, Avg Latency: {res_base.overall_avg_latency_ms:.2f}ms, Score: {res_base.score.total_score}")

    # Scenario 1: One App Server Crash
    f1 = [FailureScenario(node_id="app1", failure_type="crash", start_time=0, duration=10)]
    res_f1 = run_single_simulation(base_rps, f1)
    print(f"\n[Scenario 1: App Server 1 Crash]")
    print(f"Error Rate: {res_f1.overall_error_rate_pct:.2f}% | Avg Latency: {res_f1.overall_avg_latency_ms:.2f}ms | Score: {res_f1.score.total_score}")
    for np in res_f1.node_performances:
        if np.node_id in ["app1", "app2", "app3"]:
            print(f"  {np.node_id}: status={np.status}, CPU={np.avg_cpu_util}%, queue={np.max_queue_depth}")

    # Scenario 2: Redis Crash
    f2 = [FailureScenario(node_id="redis1", failure_type="crash", start_time=0, duration=10)]
    res_f2 = run_single_simulation(base_rps, f2)
    print(f"\n[Scenario 2: Redis Crash]")
    print(f"Error Rate: {res_f2.overall_error_rate_pct:.2f}% | Avg Latency: {res_f2.overall_avg_latency_ms:.2f}ms | Score: {res_f2.score.total_score}")
    for np in res_f2.node_performances:
        if np.node_id in ["app1", "redis1", "db1"]:
            print(f"  {np.node_id}: status={np.status}, CPU={np.avg_cpu_util}%, queue={np.max_queue_depth}")

    # Scenario 3: PostgreSQL Primary Crash
    f3 = [FailureScenario(node_id="db1", failure_type="crash", start_time=0, duration=10)]
    res_f3 = run_single_simulation(base_rps, f3)
    print(f"\n[Scenario 3: PostgreSQL Primary Crash]")
    print(f"Error Rate: {res_f3.overall_error_rate_pct:.2f}% | Avg Latency: {res_f3.overall_avg_latency_ms:.2f}ms | Score: {res_f3.score.total_score}")

    # Scenario 4: 10x Traffic Spike (100k RPS) + Latency Injection (+200ms on LB)
    f4 = [FailureScenario(node_id="lb1", failure_type="latency_injection", start_time=0, duration=10, extra_latency_ms=200.0)]
    res_f4 = run_single_simulation(100000.0, f4)
    print(f"\n[Scenario 4: 100k RPS Spike + 200ms Latency Injection on LB]")
    print(f"Error Rate: {res_f4.overall_error_rate_pct:.2f}% | Avg Latency: {res_f4.overall_avg_latency_ms:.2f}ms | Score: {res_f4.score.total_score}")

def test_cache_failure_modes():
    print("\n" + "="*80)
    print("CACHE FAILURE MODES BENCHMARK (Fail Closed vs Fail Open / Bypass Cache)")
    print("="*80)

    base_rps = 10000.0
    f_redis_crash = [FailureScenario(node_id="redis1", failure_type="crash", start_time=0, duration=10)]

    # 1. Fail Closed Mode (Default)
    graph_closed = build_benchmark_architecture()
    for n in graph_closed.nodes:
        if n.id == "redis1":
            n.data.config["cache_failure_mode"] = "fail_closed"
    engine_closed = SimulatorEngine(graph_closed, TrafficModelConfig(pattern="constant", base_rps=base_rps, peak_rps=base_rps, duration_seconds=10), f_redis_crash)
    res_closed = engine_closed.run()

    # 2. Fail Open / Bypass Cache Mode
    graph_open = build_benchmark_architecture()
    for n in graph_open.nodes:
        if n.id == "redis1":
            n.data.config["cache_failure_mode"] = "fail_open"
    engine_open = SimulatorEngine(graph_open, TrafficModelConfig(pattern="constant", base_rps=base_rps, peak_rps=base_rps, duration_seconds=10), f_redis_crash)
    res_open = engine_open.run()

    print(f"\n[Fail Closed Redis Crash]")
    print(f"  Error Rate: {res_closed.overall_error_rate_pct:.2f}% | Avg Latency: {res_closed.overall_avg_latency_ms:.2f}ms")
    db_closed = next(np for np in res_closed.node_performances if np.node_id == "db1")
    print(f"  PostgreSQL DB CPU Utilization: {db_closed.avg_cpu_util:.1f}% (Traffic blocked by cache failure)")

    print(f"\n[Fail Open / Bypass Redis Crash]")
    print(f"  Error Rate: {res_open.overall_error_rate_pct:.2f}% | Avg Latency: {res_open.overall_avg_latency_ms:.2f}ms")
    db_open = next(np for np in res_open.node_performances if np.node_id == "db1")
    print(f"  PostgreSQL DB CPU Utilization: {db_open.avg_cpu_util:.1f}% (100% traffic bypassed cache directly to DB)")

    # Assertions
    assert res_closed.overall_error_rate_pct == 100.0
    assert db_closed.avg_cpu_util == 0.0

    assert res_open.overall_error_rate_pct == 0.0
    assert db_open.avg_cpu_util > db_closed.avg_cpu_util  # DB load increases significantly under fail-open bypass!

if __name__ == "__main__":
    test_simulation_workloads()
    test_simulation_failure_scenarios()
    test_cache_failure_modes()

