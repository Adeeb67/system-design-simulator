export interface NodeConfig {
  instances?: number;
  cpu_cores?: number;
  memory_gb?: number;
  max_rps?: number;
  max_rps_per_instance?: number;
  base_latency_ms?: number;
  hit_ratio?: number;
  read_capacity_rps?: number;
  write_capacity_rps?: number;
  replicas?: number;
  max_queue_capacity?: number;
  autoscaling?: boolean;
  algorithm?: string;
  [key: string]: any;
}

export interface CustomNodeData {
  label: string;
  type: string;
  config: NodeConfig;
  status?: 'healthy' | 'warning' | 'overloaded' | 'failed';
  is_bottleneck?: boolean;
  is_spof?: boolean;
  cpu_util?: number;
  mem_util?: number;
  processed_rps?: number;
}

export interface TrafficConfig {
  pattern: 'constant' | 'ramp' | 'spike' | 'wave' | 'custom';
  base_rps: number;
  peak_rps: number;
  duration_seconds: number;
  ramp_duration_seconds?: number;
  spike_start_second?: number;
  spike_duration_seconds?: number;
}

export interface FailureScenario {
  node_id: string;
  failure_type: 'crash' | 'latency_injection' | 'capacity_degradation';
  start_time: number;
  duration: number;
  extra_latency_ms?: number;
  degradation_percent?: number;
}

export interface CategoryScore {
  score: number;
  max_score: number;
  details: string[];
}

export interface ScoreBreakdown {
  total_score: number;
  scalability: CategoryScore;
  reliability: CategoryScore;
  performance: CategoryScore;
  cost_efficiency: CategoryScore;
  security: CategoryScore;
  architecture_quality: CategoryScore;
}

export interface StepMetric {
  time: number;
  incoming_rps: number;
  processed_rps: number;
  dropped_rps: number;
  avg_latency_ms: number;
  p50_latency_ms?: number;
  p95_latency_ms: number;
  p99_latency_ms: number;
  error_rate_pct: number;
  active_nodes_count: number;
  scaling_events?: string[];
}

export interface NodePerformance {
  node_id: string;
  node_name: string;
  node_type: string;
  avg_cpu_util: number;
  avg_mem_util: number;
  max_queue_depth: number;
  processed_total: number;
  dropped_total: number;
  is_bottleneck: boolean;
  is_spof: boolean;
  status: 'healthy' | 'warning' | 'overloaded' | 'failed';
}

export interface SPOFDetail {
  node_id: string;
  node_name: string;
  spof_type: 'component' | 'instance';
  reason: string;
}

export interface SimulationResponse {
  simulation_id: string;
  duration_seconds: number;
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  overall_error_rate_pct: number;
  overall_avg_latency_ms: number;
  overall_p50_latency_ms?: number;
  overall_p95_latency_ms: number;
  overall_p99_latency_ms: number;
  timeline: StepMetric[];
  node_performances: NodePerformance[];
  bottleneck_node_id?: string;
  bottleneck_explanation?: string;
  spof_node_ids: string[];
  spof_details?: SPOFDetail[];
  validation_warnings: string[];
  score: ScoreBreakdown;
  cost_estimate_monthly_usd: number;
}

export interface AIReviewResponse {
  overview: string;
  strengths: string[];
  weaknesses: string[];
  bottleneck_analysis: string;
  reliability_risks: string[];
  scalability_risks: string[];
  security_concerns: string[];
  cost_optimization_tips: string[];
  recommended_improvements: string[];
}

export interface Challenge {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  category: string;
  description: string;
  requirements: {
    min_rps: number;
    max_p95_latency_ms: number;
    max_error_rate_pct: number;
    max_monthly_budget_usd: number;
    required_components: string[];
  };
}

export interface User {
  id: number;
  email: string;
  full_name?: string;
  created_at: string;
}

export interface Project {
  id: number;
  user_id: number;
  title: string;
  description?: string;
  architecture_json: {
    nodes: any[];
    edges: any[];
  };
  created_at: string;
  updated_at: string;
}
