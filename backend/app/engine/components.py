from typing import Dict, Any

# Component Default Configurations & Engineering Parameters
COMPONENT_DEFAULTS: Dict[str, Dict[str, Any]] = {
    "client": {
        "label": "Web/Mobile Client",
        "category": "client",
        "max_rps": 100000.0,
        "base_latency_ms": 15.0,
    },
    "dns": {
        "label": "DNS Server",
        "category": "networking",
        "max_rps": 200000.0,
        "base_latency_ms": 2.0,
    },
    "cdn": {
        "label": "Content Delivery Network (CDN)",
        "category": "networking",
        "hit_ratio": 0.70,
        "max_rps": 150000.0,
        "base_latency_ms": 5.0,
        "cache_failure_mode": "fail_closed",  # fail_closed, fail_open
    },
    "load_balancer": {
        "label": "Load Balancer",
        "category": "networking",
        "algorithm": "round_robin",  # round_robin, least_connections, weighted
        "max_rps": 50000.0,
        "base_latency_ms": 2.0,
    },
    "api_gateway": {
        "label": "API Gateway",
        "category": "networking",
        "max_rps": 25000.0,
        "base_latency_ms": 8.0,
        "rate_limit_rps": 30000.0,
    },
    "app_server": {
        "label": "Application Server",
        "category": "compute",
        "instances": 3,
        "cpu_cores": 4,
        "memory_gb": 8.0,
        "max_rps_per_instance": 1000.0,
        "base_latency_ms": 35.0,
        "autoscaling": True,
        "min_instances": 2,
        "max_instances": 10,
    },
    "worker": {
        "label": "Background Worker",
        "category": "compute",
        "instances": 2,
        "max_rps_per_instance": 500.0,
        "base_latency_ms": 100.0,
    },
    "serverless": {
        "label": "Serverless Function",
        "category": "compute",
        "concurrency_limit": 1000,
        "max_rps_per_instance": 200.0,
        "base_latency_ms": 50.0,
        "cold_start_ms": 200.0,
    },
    "redis": {
        "label": "Redis Cache",
        "category": "cache",
        "hit_ratio": 0.85,
        "max_rps": 30000.0,
        "base_latency_ms": 2.0,
        "capacity_gb": 16.0,
        "eviction_policy": "allkeys-lru",
        "cache_failure_mode": "fail_closed",  # fail_closed, fail_open
    },
    "memcached": {
        "label": "Memcached Cluster",
        "category": "cache",
        "hit_ratio": 0.80,
        "max_rps": 40000.0,
        "base_latency_ms": 1.5,
        "capacity_gb": 32.0,
        "cache_failure_mode": "fail_closed",  # fail_closed, fail_open
    },
    "sql_db": {
        "label": "PostgreSQL Primary DB",
        "category": "storage",
        "read_capacity_rps": 5000.0,
        "write_capacity_rps": 1200.0,
        "base_read_latency_ms": 12.0,
        "base_write_latency_ms": 40.0,
        "replicas": 2,
        "max_connections": 500,
    },
    "nosql_db": {
        "label": "MongoDB / DynamoDB",
        "category": "storage",
        "read_capacity_rps": 15000.0,
        "write_capacity_rps": 8000.0,
        "base_read_latency_ms": 8.0,
        "base_write_latency_ms": 15.0,
    },
    "kafka": {
        "label": "Kafka / RabbitMQ Queue",
        "category": "messaging",
        "max_queue_capacity": 100000,
        "max_producer_rps": 20000.0,
        "max_consumer_rps": 15000.0,
        "base_latency_ms": 5.0,
        "overflow_policy": "drop_newest",  # drop_newest, reject
    },
    "elasticsearch": {
        "label": "Elasticsearch Engine",
        "category": "search",
        "max_rps": 4000.0,
        "base_latency_ms": 25.0,
    },
}

def get_node_config(node_type: str, custom_config: Dict[str, Any] = None) -> Dict[str, Any]:
    defaults = COMPONENT_DEFAULTS.get(node_type, {
        "label": f"Generic {node_type}",
        "category": "compute",
        "max_rps": 1000.0,
        "base_latency_ms": 20.0
    }).copy()
    if custom_config:
        defaults.update(custom_config)
    return defaults
