from typing import List, Dict, Set, Tuple
from collections import defaultdict, deque
from app.schemas.schemas import ArchitectureGraph, CustomNode, CustomEdge

class GraphAnalyzer:
    def __init__(self, graph: ArchitectureGraph):
        self.graph = graph
        self.nodes_by_id: Dict[str, CustomNode] = {n.id: n for n in graph.nodes}
        self.adj_out: Dict[str, List[str]] = defaultdict(list)
        self.adj_in: Dict[str, List[str]] = defaultdict(list)

        for edge in graph.edges:
            self.adj_out[edge.source].append(edge.target)
            self.adj_in[edge.target].append(edge.source)

    def validate(self) -> List[str]:
        warnings = []
        if not self.graph.nodes:
            warnings.append("Graph is empty. Please drag components onto the canvas.")
            return warnings

        # Entry point check
        clients = [n for n in self.graph.nodes if n.type == "client"]
        if not clients:
            warnings.append("No Client component found. Add a Client component to represent incoming traffic entry point.")

        # Disconnected node check
        for n in self.graph.nodes:
            if not self.adj_out[n.id] and not self.adj_in[n.id] and len(self.graph.nodes) > 1:
                warnings.append(f"Component '{n.data.label}' ({n.id}) is disconnected from the rest of the architecture.")

        # Missing database/storage check
        has_app = any(n.type in ["app_server", "worker", "serverless", "container"] for n in self.graph.nodes)
        has_db = any(n.type in ["sql_db", "nosql_db"] for n in self.graph.nodes)
        if has_app and not has_db:
            warnings.append("Architecture contains Compute components but no Storage/Database component.")

        return warnings

    def find_spof_details(self) -> List[Dict[str, str]]:
        """
        Detect Single Points of Failure (SPOFs) with explainable details.
        Differentiates:
        A. Topology SPOF: Sole gateway component on data path.
        B. Instance SPOF: Single instance with autoscaling disabled.
        C. Redundant Cluster: Multi-instance / autoscaled node (NOT a SPOF).
        """
        clients = [n.id for n in self.graph.nodes if n.type == "client"]
        storages = [n.id for n in self.graph.nodes if n.type in ["sql_db", "nosql_db"]]

        if not clients or not storages:
            return []

        # Reachability helper
        def can_reach_storage(removed_node_id: str = None) -> bool:
            visited = set()
            queue = deque(clients)
            while queue:
                curr = queue.popleft()
                if curr == removed_node_id:
                    continue
                if curr in storages:
                    return True
                visited.add(curr)
                for neighbor in self.adj_out[curr]:
                    if neighbor not in visited and neighbor != removed_node_id:
                        visited.add(neighbor)
                        queue.append(neighbor)
            return False

        if not can_reach_storage(None):
            return []

        spof_details = []
        candidate_nodes = [n for n in self.graph.nodes if n.id not in clients]

        for node_obj in candidate_nodes:
            cand_id = node_obj.id
            node_name = node_obj.data.label or f"Component {cand_id}"
            config = node_obj.data.config or {}
            
            instances = config.get("instances", 1)
            autoscaling = config.get("autoscaling", False)
            replicas = config.get("replicas", 1)

            # Check internal tier redundancy
            has_instance_redundancy = (instances > 1) or autoscaling or (replicas > 1)
            is_critical_path = not can_reach_storage(cand_id)

            if is_critical_path:
                if not has_instance_redundancy:
                    # Critical path AND no internal redundancy = SPOF
                    if node_obj.type == "load_balancer":
                        reason = f"Load Balancer '{node_name}' is the sole ingress gateway with no secondary LB redundancy."
                    elif node_obj.type in ["sql_db", "nosql_db"]:
                        reason = f"Database '{node_name}' operates as a single primary instance with no read replicas or failover."
                    else:
                        reason = f"Component '{node_name}' is the single point on the data path with 1 instance and autoscaling disabled."
                    
                    spof_details.append({
                        "node_id": cand_id,
                        "node_name": node_name,
                        "spof_type": "component" if node_obj.type in ["load_balancer", "sql_db"] else "instance",
                        "reason": reason
                    })

        return spof_details

    def find_spofs(self) -> List[str]:
        """Returns list of node IDs that are SPOFs."""
        return [item["node_id"] for item in self.find_spof_details()]

    def get_execution_order(self) -> List[str]:
        """Returns topological sorting order of node IDs starting from clients."""
        in_degree = defaultdict(int)
        for n in self.graph.nodes:
            in_degree[n.id] = len(self.adj_in[n.id])

        queue = deque([n.id for n in self.graph.nodes if in_degree[n.id] == 0])
        order = []

        while queue:
            curr = queue.popleft()
            order.append(curr)
            for neighbor in self.adj_out[curr]:
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)

        # Include remaining nodes in case of cycles
        for n in self.graph.nodes:
            if n.id not in order:
                order.append(n.id)

        return order
