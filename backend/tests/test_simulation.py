from app.schemas.schemas import ArchitectureGraph, CustomNode, CustomEdge, NodeData, TrafficModelConfig, FailureScenario
from app.engine.simulator import SimulatorEngine
from app.engine.graph import GraphAnalyzer
from app.engine.scorer import calculate_system_score

def create_sample_graph() -> ArchitectureGraph:
    nodes = [
        CustomNode(id="client-1", type="client", position={"x": 50, "y": 100}, data=NodeData(label="Web Client", type="client")),
        CustomNode(id="lb-1", type="load_balancer", position={"x": 250, "y": 100}, data=NodeData(label="Load Balancer", type="load_balancer")),
        CustomNode(id="app-1", type="app_server", position={"x": 450, "y": 100}, data=NodeData(label="App Server 1", type="app_server", config={"instances": 2})),
        CustomNode(id="redis-1", type="redis", position={"x": 650, "y": 50}, data=NodeData(label="Redis Cache", type="redis", config={"hit_ratio": 0.8})),
        CustomNode(id="db-1", type="sql_db", position={"x": 650, "y": 200}, data=NodeData(label="Primary Postgres", type="sql_db", config={"replicas": 2})),
    ]
    edges = [
        CustomEdge(id="e1", source="client-1", target="lb-1"),
        CustomEdge(id="e2", source="lb-1", target="app-1"),
        CustomEdge(id="e3", source="app-1", target="redis-1"),
        CustomEdge(id="e4", source="app-1", target="db-1"),
    ]
    return ArchitectureGraph(nodes=nodes, edges=edges)

def test_graph_validation():
    graph = create_sample_graph()
    analyzer = GraphAnalyzer(graph)
    warnings = analyzer.validate()
    assert len(warnings) == 0

def test_spof_detection():
    graph = create_sample_graph()
    analyzer = GraphAnalyzer(graph)
    spofs = analyzer.find_spofs()
    spof_details = analyzer.find_spof_details()
    # Load Balancer has instances=1, so it is the sole non-redundant component SPOF
    assert "lb-1" in spofs
    # App Server has instances=2 (redundant cluster), so it must NOT be a SPOF
    assert "app-1" not in spofs
    # Primary Postgres has replicas=2, so it must NOT be a SPOF
    assert "db-1" not in spofs
    assert any(sd["node_id"] == "lb-1" for sd in spof_details)

def test_app_server_cluster_instances_3_autoscaling_not_spof():
    nodes = [
        CustomNode(id="client-1", type="client", position={"x": 50, "y": 100}, data=NodeData(label="Web Client", type="client")),
        CustomNode(id="lb-1", type="load_balancer", position={"x": 250, "y": 100}, data=NodeData(label="LB 1", type="load_balancer", config={"instances": 2})),
        CustomNode(id="app-1", type="app_server", position={"x": 450, "y": 100}, data=NodeData(label="App Server Cluster", type="app_server", config={"instances": 3, "autoscaling": True})),
        CustomNode(id="db-1", type="sql_db", position={"x": 650, "y": 100}, data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"replicas": 2})),
    ]
    edges = [
        CustomEdge(id="e1", source="client-1", target="lb-1"),
        CustomEdge(id="e2", source="lb-1", target="app-1"),
        CustomEdge(id="e3", source="app-1", target="db-1"),
    ]
    graph = ArchitectureGraph(nodes=nodes, edges=edges)
    analyzer = GraphAnalyzer(graph)
    spof_details = analyzer.find_spof_details()
    spofs = analyzer.find_spofs()

    # With LB instances=2, App instances=3 + autoscaling=true, DB replicas=2: NO SPOFs exist!
    assert "app-1" not in spofs
    assert "db-1" not in spofs
    assert "lb-1" not in spofs
    assert len(spofs) == 0
    assert len(spof_details) == 0

def test_deterministic_simulation():
    graph = create_sample_graph()
    traffic = TrafficModelConfig(pattern="constant", base_rps=2000.0, duration_seconds=10)
    failures = [FailureScenario(node_id="app-1", failure_type="latency_injection", start_time=3, duration=4, extra_latency_ms=150.0)]

    engine = SimulatorEngine(graph=graph, traffic_config=traffic, failures=failures)
    result = engine.run()

    assert result.duration_seconds == 10
    assert result.total_requests > 0
    assert result.score.total_score > 0.0
    assert len(result.timeline) == 10
    # Latency should rise during latency injection at t=3..6
    lat_at_2 = result.timeline[2].avg_latency_ms
    lat_at_4 = result.timeline[4].avg_latency_ms
    assert lat_at_4 > lat_at_2

def test_6_node_architecture_simulation_spof_count():
    nodes = [
        CustomNode(id="c1", type="client", position={"x": 50, "y": 180}, data=NodeData(label="Web / Mobile Client", type="client", config={})),
        CustomNode(id="cdn1", type="cdn", position={"x": 280, "y": 80}, data=NodeData(label="Cloudflare CDN", type="cdn", config={"hit_ratio": 0.75})),
        CustomNode(id="lb1", type="load_balancer", position={"x": 280, "y": 280}, data=NodeData(label="API Load Balancer", type="load_balancer", config={"algorithm": "round_robin"})),
        CustomNode(id="app1", type="app_server", position={"x": 540, "y": 180}, data=NodeData(label="App Server Cluster", type="app_server", config={"instances": 3, "cpu_cores": 4, "autoscaling": True})),
        CustomNode(id="redis1", type="redis", position={"x": 800, "y": 80}, data=NodeData(label="Redis Cache", type="redis", config={"hit_ratio": 0.85})),
        CustomNode(id="db1", type="sql_db", position={"x": 800, "y": 280}, data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"read_capacity_rps": 5000, "replicas": 2})),
    ]
    edges = [
        CustomEdge(id="e-c1-cdn", source="c1", target="cdn1"),
        CustomEdge(id="e-c1-lb", source="c1", target="lb1"),
        CustomEdge(id="e-cdn-lb", source="cdn1", target="lb1"),
        CustomEdge(id="e-lb-app", source="lb1", target="app1"),
        CustomEdge(id="e-app-redis", source="app1", target="redis1"),
        CustomEdge(id="e-app-db", source="app1", target="db1"),
    ]
    graph = ArchitectureGraph(nodes=nodes, edges=edges)
    traffic = TrafficModelConfig(pattern="constant", base_rps=1000.0, duration_seconds=5)

    engine = SimulatorEngine(graph=graph, traffic_config=traffic, failures=[])
    result = engine.run()

    # The 6-node architecture must yield EXACTLY 1 SPOF (the API Load Balancer)
    assert len(result.spof_node_ids) == 1
    assert result.spof_node_ids == ["lb1"]
    assert len(result.spof_details) == 1
    assert result.spof_details[0]["node_id"] == "lb1"

    # Reliability score details should reflect deduction for exactly 1 SPOF
    assert result.score.reliability.score == 16.0
    rel_details = result.score.reliability.details
    spof_rel_entries = [d for d in rel_details if "Single Point" in d]
    assert len(spof_rel_entries) == 1
    assert "-4: Detected 1 Single Point(s) of Failure." in spof_rel_entries[0]

def test_6_node_architecture_spike_performance_and_latency():
    nodes = [
        CustomNode(id="c1", type="client", position={"x": 50, "y": 180}, data=NodeData(label="Web / Mobile Client", type="client", config={})),
        CustomNode(id="cdn1", type="cdn", position={"x": 280, "y": 80}, data=NodeData(label="Cloudflare CDN", type="cdn", config={"hit_ratio": 0.75})),
        CustomNode(id="lb1", type="load_balancer", position={"x": 280, "y": 280}, data=NodeData(label="API Load Balancer", type="load_balancer", config={"algorithm": "round_robin"})),
        CustomNode(id="app1", type="app_server", position={"x": 540, "y": 180}, data=NodeData(label="App Server Cluster", type="app_server", config={"instances": 3, "cpu_cores": 4, "autoscaling": True})),
        CustomNode(id="redis1", type="redis", position={"x": 800, "y": 80}, data=NodeData(label="Redis Cache", type="redis", config={"hit_ratio": 0.85})),
        CustomNode(id="db1", type="sql_db", position={"x": 800, "y": 280}, data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"read_capacity_rps": 5000, "replicas": 2})),
    ]
    edges = [
        CustomEdge(id="e-c1-cdn", source="c1", target="cdn1"),
        CustomEdge(id="e-c1-lb", source="c1", target="lb1"),
        CustomEdge(id="e-cdn-lb", source="cdn1", target="lb1"),
        CustomEdge(id="e-lb-app", source="lb1", target="app1"),
        CustomEdge(id="e-app-redis", source="app1", target="redis1"),
        CustomEdge(id="e-app-db", source="app1", target="db1"),
    ]
    graph = ArchitectureGraph(nodes=nodes, edges=edges)
    traffic = TrafficModelConfig(pattern="spike", base_rps=1000.0, peak_rps=15000.0, duration_seconds=60, spike_start_second=20, spike_duration_seconds=15)

    engine = SimulatorEngine(graph=graph, traffic_config=traffic, failures=[])
    result = engine.run()

    # Preserved SPOF & Reliability invariants
    assert len(result.spof_node_ids) == 1
    assert result.spof_node_ids == ["lb1"]
    assert result.score.reliability.score == 16.0

    # Multi-instance M/M/c queuing latency remains well within 200ms SLA
    assert result.overall_p95_latency_ms <= 200.0
    assert result.score.performance.score == 20.0

def test_ai_review_healthy_utilization_threshold():
    from app.ai.reviewer import generate_ai_review
    from app.schemas.schemas import AIReviewRequest

    nodes = [
        CustomNode(id="c1", type="client", position={"x": 50, "y": 180}, data=NodeData(label="Web / Mobile Client", type="client", config={})),
        CustomNode(id="cdn1", type="cdn", position={"x": 280, "y": 80}, data=NodeData(label="Cloudflare CDN", type="cdn", config={"hit_ratio": 0.75})),
        CustomNode(id="lb1", type="load_balancer", position={"x": 280, "y": 280}, data=NodeData(label="API Load Balancer", type="load_balancer", config={"algorithm": "round_robin"})),
        CustomNode(id="app1", type="app_server", position={"x": 540, "y": 180}, data=NodeData(label="App Server Cluster", type="app_server", config={"instances": 3, "cpu_cores": 4, "autoscaling": True})),
        CustomNode(id="redis1", type="redis", position={"x": 800, "y": 80}, data=NodeData(label="Redis Cache", type="redis", config={"hit_ratio": 0.85})),
        CustomNode(id="db1", type="sql_db", position={"x": 800, "y": 280}, data=NodeData(label="PostgreSQL Primary", type="sql_db", config={"read_capacity_rps": 5000, "replicas": 2})),
    ]
    edges = [
        CustomEdge(id="e-c1-cdn", source="c1", target="cdn1"),
        CustomEdge(id="e-c1-lb", source="c1", target="lb1"),
        CustomEdge(id="e-cdn-lb", source="cdn1", target="lb1"),
        CustomEdge(id="e-lb-app", source="lb1", target="app1"),
        CustomEdge(id="e-app-redis", source="app1", target="redis1"),
        CustomEdge(id="e-app-db", source="app1", target="db1"),
    ]
    graph = ArchitectureGraph(nodes=nodes, edges=edges)
    traffic = TrafficModelConfig(pattern="spike", base_rps=1000.0, peak_rps=15000.0, duration_seconds=60, spike_start_second=20, spike_duration_seconds=15)

    engine = SimulatorEngine(graph=graph, traffic_config=traffic, failures=[])
    sim_result = engine.run()

    req = AIReviewRequest(architecture=graph, simulation_results=sim_result)
    ai_review = generate_ai_review(req)

    # Component with ~31% peak utilization MUST NOT be classified as a capacity bottleneck
    app_perf = next(np for np in sim_result.node_performances if np.node_id == "app1")
    assert app_perf.avg_cpu_util < 70.0

    # Weaknesses must NOT claim capacity saturation at App Server Cluster
    assert not any("Capacity saturation at 'App Server Cluster'" in w for w in ai_review.weaknesses)
    assert not any("Capacity bottleneck detected at 'App Server Cluster'" in w for w in ai_review.weaknesses)

    # Recommendations must NOT suggest scaling out App Server Cluster when utilization is healthy
    assert not any("Scale out instance count" in r and "App Server Cluster" in r for r in ai_review.recommended_improvements)

    # Bottleneck analysis must state no critical capacity bottlenecks detected
    assert "No critical capacity bottlenecks detected" in ai_review.bottleneck_analysis



