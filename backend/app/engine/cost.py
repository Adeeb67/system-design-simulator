from typing import Dict, Any
from app.schemas.schemas import ArchitectureGraph

# Cost Abstraction Rates (USD per month)
CLOUD_RATES: Dict[str, Dict[str, float]] = {
    "app_server": 30.0,       # ~$30/mo per core instance
    "load_balancer": 25.0,    # ALB baseline $25/mo
    "api_gateway": 35.0,      # API GW baseline
    "redis": 45.0,            # ElastiCache baseline
    "memcached": 40.0,
    "sql_db": 90.0,           # r6g.large DB instance ~$90/mo
    "nosql_db": 75.0,         # DynamoDB capacity
    "kafka": 80.0,            # MSK cluster baseline
    "elasticsearch": 110.0,   # OpenSearch cluster
    "cdn": 20.0,              # CloudFront bandwidth estimate
    "worker": 25.0,
    "serverless": 15.0,
    "client": 0.0,
    "dns": 5.0,
    "observability": 20.0
}

def estimate_cloud_cost(graph: ArchitectureGraph, nodes_config: Dict[str, Dict[str, Any]]) -> float:
    total_cost = 0.0

    for node in graph.nodes:
        ntype = node.type
        cfg = nodes_config.get(node.id, {})
        base_rate = CLOUD_RATES.get(ntype, 20.0)

        if ntype == "app_server":
            instances = cfg.get("instances", 1)
            total_cost += base_rate * instances
        elif ntype == "sql_db":
            replicas = cfg.get("replicas", 1)
            total_cost += base_rate * (1 + replicas)
        elif ntype == "worker":
            instances = cfg.get("instances", 1)
            total_cost += base_rate * instances
        else:
            total_cost += base_rate

    return max(15.0, total_cost)
