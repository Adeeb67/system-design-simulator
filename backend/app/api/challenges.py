from fastapi import APIRouter
from typing import List, Dict, Any

router = APIRouter(prefix="/challenges", tags=["Challenges"])

CHALLENGES = [
    {
        "id": "url_shortener",
        "title": "High Throughput URL Shortener",
        "difficulty": "Beginner",
        "category": "Web Services",
        "description": "Design a scalable URL shortener handling 50,000 req/sec read traffic, P95 latency < 50ms, and budget under $300/mo.",
        "requirements": {
            "min_rps": 50000,
            "max_p95_latency_ms": 50.0,
            "max_error_rate_pct": 1.0,
            "max_monthly_budget_usd": 300.0,
            "required_components": ["load_balancer", "redis", "sql_db"]
        }
    },
    {
        "id": "ride_sharing",
        "title": "Real-Time Ride Sharing Service",
        "difficulty": "Intermediate",
        "category": "Distributed Systems",
        "description": "Architect a real-time driver tracking and dispatch system handling 100,000 location updates/sec with async message queues.",
        "requirements": {
            "min_rps": 100000,
            "max_p95_latency_ms": 80.0,
            "max_error_rate_pct": 2.0,
            "max_monthly_budget_usd": 800.0,
            "required_components": ["api_gateway", "kafka", "app_server", "nosql_db"]
        }
    },
    {
        "id": "video_streaming",
        "title": "Global Video Streaming Platform",
        "difficulty": "Advanced",
        "category": "Media Platforms",
        "description": "Design a global streaming backend serving 200,000 concurrent viewers with low edge latency and zero single points of failure.",
        "requirements": {
            "min_rps": 200000,
            "max_p95_latency_ms": 30.0,
            "max_error_rate_pct": 0.5,
            "max_monthly_budget_usd": 1500.0,
            "required_components": ["cdn", "load_balancer", "redis", "nosql_db"]
        }
    },
    {
        "id": "payment_gateway",
        "title": "Mission-Critical Payment Processor",
        "difficulty": "Expert",
        "category": "FinTech",
        "description": "Architect a fault-tolerant payment system processing 10,000 transactions/sec with zero request loss during region outage.",
        "requirements": {
            "min_rps": 10000,
            "max_p95_latency_ms": 100.0,
            "max_error_rate_pct": 0.0,
            "max_monthly_budget_usd": 2000.0,
            "required_components": ["api_gateway", "app_server", "kafka", "sql_db"]
        }
    }
]

@router.get("", response_model=List[Dict[str, Any]])
def list_challenges():
    return CHALLENGES
