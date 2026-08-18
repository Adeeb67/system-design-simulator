import React, { useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, BarChart, Bar, Legend
} from 'recharts';
import {
  Activity, AlertTriangle, CheckCircle2, Cpu, Flame, Clock, Award, DollarSign, ChevronDown, ChevronUp, AlertOctagon
} from 'lucide-react';
import { useStore } from '@/store/useStore';

export const ObservabilityDashboard: React.FC = () => {
  const simulationResults = useStore((s) => s.simulationResults);
  const currentTimeStep = useStore((s) => s.currentTimeStep);
  const setCurrentTimeStep = useStore((s) => s.setCurrentTimeStep);
  const [showScoreDetails, setShowScoreDetails] = useState(true);

  if (!simulationResults) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center select-none">
        <Activity className="w-12 h-12 text-slate-700 mb-4 animate-pulse" />
        <h3 className="text-lg font-bold text-slate-300">No Simulation Data Generated Yet</h3>
        <p className="text-sm text-slate-500 max-w-md mt-1">
          Click <strong className="text-cyan-400 font-semibold">"SIMULATE ARCHITECTURE"</strong> in the top header bar to run the deterministic simulation engine and calculate real metrics.
        </p>
      </div>
    );
  }

  const res = simulationResults;
  const score = res.score;
  const currentMetric = res.timeline[currentTimeStep] || res.timeline[0];

  const categoryExplanations: Record<string, string> = {
    scalability: "Measures horizontal scaling capability (LB, Autoscaling, Cache layer)",
    reliability: "Evaluates fault tolerance (Single Points of Failure, DB Replicas, Error Rate)",
    performance: "Assesses response latency against SLA targets (P95 <= 200ms)",
    cost_efficiency: "Checks for over-provisioning vs active traffic throughput",
    security: "Verifies perimeter control (API Gateway) and DB layer isolation",
    architecture_quality: "Evaluates decoupling (Message Queues) and Observability integration"
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-none">
      {/* Top Overview KPI Cards */}
      <div className="grid grid-cols-6 gap-4">
        {/* Total Score */}
        <div className="col-span-2 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between shadow-xl">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">System Design Score</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-cyan-400">{score.total_score}</span>
              <span className="text-xs text-slate-500 font-mono">/ 100</span>
            </div>
            <button
              onClick={() => setShowScoreDetails(!showScoreDetails)}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 mt-2 font-medium"
            >
              {showScoreDetails ? 'Hide Score Breakdown' : 'View Transparent Breakdown'}
              {showScoreDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl">
            <Award className="w-8 h-8 text-cyan-400" />
          </div>
        </div>

        {/* Requests & Error Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Workload</span>
          <h4 className="text-xl font-bold text-slate-100 mt-1">{res.total_requests.toLocaleString()} <span className="text-xs text-slate-400 font-normal">req</span></h4>
          <span className={`text-[11px] font-mono mt-1 block font-semibold ${res.overall_error_rate_pct > 2 ? 'text-red-400' : 'text-emerald-400'}`}>
            {res.overall_error_rate_pct}% Error Rate
          </span>
        </div>

        {/* P50 Latency */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">P50 Latency</span>
          <h4 className="text-xl font-bold text-cyan-400 mt-1">{res.overall_p50_latency_ms || res.overall_avg_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span></h4>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Median Latency</span>
        </div>

        {/* P95 Latency */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">P95 Latency</span>
          <h4 className="text-xl font-bold text-amber-400 mt-1">{res.overall_p95_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span></h4>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Avg: {res.overall_avg_latency_ms}ms</span>
        </div>

        {/* P99 Latency */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">P99 Latency</span>
          <h4 className="text-xl font-bold text-purple-400 mt-1">{res.overall_p99_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span></h4>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Tail Latency SLA</span>
        </div>

        {/* Monthly Cost */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cloud Est. Cost</span>
          <h4 className="text-xl font-bold text-emerald-400 mt-1">${res.cost_estimate_monthly_usd.toLocaleString()} <span className="text-xs text-slate-400 font-normal">/mo</span></h4>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">AWS / GCP / Azure</span>
        </div>
      </div>

      {/* Expandable Score Breakdown Panel */}
      {showScoreDetails && (
        <div className="bg-slate-900/90 border border-cyan-500/30 rounded-xl p-5 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Transparent 100-Point System Design Score Breakdown</h4>
            <span className="text-[11px] text-slate-400 font-mono">Calculated across 6 engineering dimensions</span>
          </div>
          <div className="grid grid-cols-3 gap-4 text-xs">
            {Object.entries(score).map(([key, cat]: [string, any]) => {
              if (key === 'total_score') return null;
              const explanation = categoryExplanations[key] || '';
              return (
                <div key={key} className="bg-slate-950 border border-slate-800 p-3.5 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-200 capitalize">{key.replace('_', ' ')}</span>
                    <span className="font-mono font-bold text-cyan-400">{cat.score} / {cat.max_score}</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${(cat.score / cat.max_score) * 100}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-500 italic">{explanation}</p>
                  <ul className="text-[11px] text-slate-400 space-y-1 pt-1 border-t border-slate-900">
                    {cat.details?.map((d: string, i: number) => (
                      <li key={i} className="flex items-start gap-1 text-[10.5px]">
                        <span className="text-cyan-500">•</span> {d}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SPOF & Bottleneck Critical Banners */}
      {(res.spof_node_ids.length > 0 || res.bottleneck_explanation) && (
        <div className="grid grid-cols-2 gap-4">
          {res.spof_node_ids.length > 0 && (
            <div className="bg-red-950/40 border border-red-800/80 p-4 rounded-xl flex items-start gap-3 text-xs">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-bold text-red-300 uppercase tracking-wide">Single Point of Failure (SPOF) Analysis</h5>
                {res.spof_details && res.spof_details.length > 0 ? (
                  <ul className="space-y-1 pt-1 text-red-200/90 text-[11px]">
                    {res.spof_details.map((sd, idx) => (
                      <li key={idx} className="flex items-start gap-1">
                        <span>•</span> <span><strong>{sd.node_name}</strong>: {sd.reason}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-red-200/90 mt-1">
                    The graph topology contains <strong>{res.spof_node_ids.length} critical SPOF component(s)</strong>. Outage at these nodes will completely break client requests.
                  </p>
                )}
              </div>
            </div>
          )}

          {res.bottleneck_explanation && (
            <div className="bg-amber-950/40 border border-amber-800/80 p-4 rounded-xl flex items-start gap-3 text-xs">
              <Flame className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-amber-300 uppercase tracking-wide">Primary Performance Bottleneck</h5>
                <p className="text-amber-200/90 mt-1">{res.bottleneck_explanation}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Timeline Playback Slider & Scaling Events */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 shadow-md">
        <div className="flex items-center gap-4">
          <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-mono text-slate-300 shrink-0">Time: <strong className="text-cyan-400">{currentTimeStep}s</strong> / {res.duration_seconds}s</span>
          <input
            type="range"
            min="0"
            max={res.duration_seconds - 1}
            value={currentTimeStep}
            onChange={(e) => setCurrentTimeStep(Number(e.target.value))}
            className="w-full accent-cyan-500 cursor-pointer"
          />
        </div>

        {/* Scaling Events Banner */}
        {currentMetric.scaling_events && currentMetric.scaling_events.length > 0 && (
          <div className="bg-cyan-950/60 border border-cyan-800/80 p-2.5 rounded-lg flex items-center gap-2 text-xs text-cyan-300 animate-fadeIn">
            <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="font-mono">{currentMetric.scaling_events.join(' | ')}</span>
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Workload Throughput & Drops (Area Chart) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Workload Throughput (RPS)</h4>
            <span className="text-[11px] font-mono text-slate-400">Processed vs Dropped</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={res.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                <Legend />
                <Area type="monotone" dataKey="incoming_rps" name="Incoming RPS" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.15} />
                <Area type="monotone" dataKey="processed_rps" name="Processed RPS" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                <Area type="monotone" dataKey="dropped_rps" name="Dropped RPS" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Response Latency Profile (Line Chart) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Latency Profile (ms)</h4>
            <span className="text-[11px] font-mono text-slate-400">P50 / P95 / P99</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={res.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                <Legend />
                <Line type="monotone" dataKey="avg_latency_ms" name="Avg Latency" stroke="#38bdf8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="p95_latency_ms" name="P95 Latency" stroke="#f59e0b" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="p99_latency_ms" name="P99 Latency" stroke="#c084fc" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Component Resource Saturation Bar Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl">
        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Component Resource Utilization (%)</h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={res.node_performances}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="node_name" stroke="#64748b" fontSize={10} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
              <Legend />
              <Bar dataKey="avg_cpu_util" name="Average CPU %" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="avg_mem_util" name="Average RAM %" fill="#a855f7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
