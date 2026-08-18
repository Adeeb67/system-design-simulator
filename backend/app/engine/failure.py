from typing import List, Dict, Any
from app.schemas.schemas import FailureScenario

class FailureManager:
    def __init__(self, failures: List[FailureScenario]):
        self.failures = failures

    def get_active_failures_at(self, current_time: int) -> Dict[str, List[FailureScenario]]:
        """Returns map of node_id -> active failure scenarios at time step t."""
        active: Dict[str, List[FailureScenario]] = {}
        for f in self.failures:
            end_time = f.start_time + f.duration
            if f.start_time <= current_time < end_time:
                if f.node_id not in active:
                    active[f.node_id] = []
                active[f.node_id].append(f)
        return active
