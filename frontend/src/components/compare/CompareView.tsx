import React, { useState } from 'react';
import { GitCompare, ArrowRight, CheckCircle2, TrendingUp, TrendingDown, Layers, Award, DollarSign, Clock } from 'lucide-react';
import { useStore } from '@/store/useStore';

export const CompareView: React.FC = () => {
  const snapshots = useStore((s) => s.snapshots);
  const saveSnapshot = useStore((s) => s.saveSnapshot);
  const deleteSnapshot = useStore((s) => s.deleteSnapshot);
  const simulationResults = useStore((s) => s.simulationResults);

  const [snap1Id, setSnap1Id] = useState<string>(snapshots[0]?.id || '');
  const [snap2Id, setSnap2Id] = useState<string>(snapshots[1]?.id || '');
  const [snapshotNameInput, setSnapshotNameInput] = useState('');

  const snap1 = snapshots.find((s) => s.id === snap1Id) || snapshots[0];
  const snap2 = snapshots.find((s) => s.id === snap2Id) || snapshots[1];

  const handleCreateSnapshot = () => {
    saveSnapshot(snapshotNameInput);
    setSnapshotNameInput('');
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-none">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/70 via-slate-900 to-slate-900 border border-blue-800/60 p-6 rounded-xl shadow-2xl flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-blue-400" />
            <h3 className="text-lg font-bold text-white tracking-wide">What-If Architecture Comparison</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Save architecture snapshots as you iterate. Compare performance, latency, reliability, SPOFs, and cloud costs side-by-side.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Snapshot name (e.g. Add Redis Cache)"
            value={snapshotNameInput}
            onChange={(e) => setSnapshotNameInput(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleCreateSnapshot}
            disabled={!simulationResults}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors"
          >
            Save Current Snapshot
          </button>
        </div>
      </div>

      {snapshots.length < 2 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 space-y-3">
          <GitCompare className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
          <h4 className="text-base font-bold text-slate-200">Create at least 2 snapshots to compare</h4>
          <p className="text-xs max-w-md mx-auto text-slate-500">
            Run a simulation on your initial architecture, click <strong className="text-blue-400 font-semibold">"Save Current Snapshot"</strong>, then modify component configs on the canvas (e.g., add replicas or caching) and save a second snapshot to compare side-by-side.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Selectors */}
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Baseline Architecture A</label>
              <select
                value={snap1Id}
                onChange={(e) => setSnap1Id(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 font-medium"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.timestamp})
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Optimized Architecture B</label>
              <select
                value={snap2Id}
                onChange={(e) => setSnap2Id(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 font-medium"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.timestamp})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparison Cards */}
          {snap1 && snap2 && (
            <div className="grid grid-cols-2 gap-6 text-xs">
              {/* Architecture A Details */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <h4 className="font-bold text-slate-100 text-sm">{snap1.name}</h4>
                  <span className="text-[10px] font-mono text-slate-500">{snap1.timestamp}</span>
                </div>

                {snap1.simulationResults ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-baseline bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <span className="text-slate-400 font-semibold">System Design Score</span>
                      <span className="text-2xl font-bold text-cyan-400">{snap1.simulationResults.score.total_score} <span className="text-xs font-normal text-slate-500">/ 100</span></span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono">
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                        P50 / P95 Latency: <strong className="text-amber-400">{snap1.simulationResults.overall_p50_latency_ms || snap1.simulationResults.overall_avg_latency_ms}ms / {snap1.simulationResults.overall_p95_latency_ms}ms</strong>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                        Error Rate: <strong className="text-red-400">{snap1.simulationResults.overall_error_rate_pct}%</strong>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                        SPOF Count: <strong className="text-slate-100">{snap1.simulationResults.spof_node_ids.length}</strong>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                        Cloud Cost: <strong className="text-emerald-400">${snap1.simulationResults.cost_estimate_monthly_usd}/mo</strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">No simulation data for this snapshot.</p>
                )}
              </div>

              {/* Architecture B Details */}
              <div className="bg-slate-900 border border-blue-900/60 rounded-xl p-5 space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <h4 className="font-bold text-blue-300 text-sm">{snap2.name}</h4>
                  <span className="text-[10px] font-mono text-slate-500">{snap2.timestamp}</span>
                </div>

                {snap2.simulationResults && snap1.simulationResults ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-baseline bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <span className="text-slate-400 font-semibold">System Design Score</span>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold text-cyan-400">{snap2.simulationResults.score.total_score}</span>
                        {snap2.simulationResults.score.total_score >= snap1.simulationResults.score.total_score ? (
                          <span className="text-xs font-bold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800 flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" /> +{(snap2.simulationResults.score.total_score - snap1.simulationResults.score.total_score).toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-red-400 bg-red-950 px-1.5 py-0.5 rounded border border-red-800 flex items-center gap-0.5">
                            <TrendingDown className="w-3 h-3" /> {(snap2.simulationResults.score.total_score - snap1.simulationResults.score.total_score).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono">
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
                        <span>P95 Latency: <strong className="text-amber-400">{snap2.simulationResults.overall_p95_latency_ms}ms</strong></span>
                        <span className={`text-[10px] font-bold ${snap2.simulationResults.overall_p95_latency_ms <= snap1.simulationResults.overall_p95_latency_ms ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(snap2.simulationResults.overall_p95_latency_ms - snap1.simulationResults.overall_p95_latency_ms).toFixed(1)}ms
                        </span>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
                        <span>Errors: <strong className="text-red-400">{snap2.simulationResults.overall_error_rate_pct}%</strong></span>
                        <span className={`text-[10px] font-bold ${snap2.simulationResults.overall_error_rate_pct <= snap1.simulationResults.overall_error_rate_pct ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(snap2.simulationResults.overall_error_rate_pct - snap1.simulationResults.overall_error_rate_pct).toFixed(1)}%
                        </span>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
                        <span>SPOF Count: <strong className="text-slate-100">{snap2.simulationResults.spof_node_ids.length}</strong></span>
                        <span className={`text-[10px] font-bold ${snap2.simulationResults.spof_node_ids.length <= snap1.simulationResults.spof_node_ids.length ? 'text-emerald-400' : 'text-red-400'}`}>
                          {snap2.simulationResults.spof_node_ids.length - snap1.simulationResults.spof_node_ids.length}
                        </span>
                      </div>

                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center">
                        <span>Cloud Cost: <strong className="text-emerald-400">${snap2.simulationResults.cost_estimate_monthly_usd}/mo</strong></span>
                        <span className={`text-[10px] font-bold ${snap2.simulationResults.cost_estimate_monthly_usd <= snap1.simulationResults.cost_estimate_monthly_usd ? 'text-emerald-400' : 'text-amber-400'}`}>
                          ${(snap2.simulationResults.cost_estimate_monthly_usd - snap1.simulationResults.cost_estimate_monthly_usd).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">No simulation data for comparison.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
