import React, { useState, useEffect } from 'react';
import { Sliders, Trash2, X, AlertTriangle, Zap, ShieldAlert } from 'lucide-react';
import { useStore } from '@/store/useStore';

export const Inspector: React.FC = () => {
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useStore((s) => s.setSelectedNodeId);
  const nodes = useStore((s) => s.nodes);
  const updateNodeConfig = useStore((s) => s.updateNodeConfig);
  const deleteNode = useStore((s) => s.deleteNode);
  const addFailureScenario = useStore((s) => s.addFailureScenario);
  const failures = useStore((s) => s.failures);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  const [label, setLabel] = useState('');
  const [instances, setInstances] = useState(1);
  const [maxRps, setMaxRps] = useState(1000);
  const [latencyMs, setLatencyMs] = useState(20);
  const [hitRatio, setHitRatio] = useState(0.8);
  const [replicas, setReplicas] = useState(1);
  const [autoscaling, setAutoscaling] = useState(false);

  // Failure Injection Form State
  const [failType, setFailType] = useState<'crash' | 'latency_injection' | 'capacity_degradation'>('crash');
  const [failStart, setFailStart] = useState(15);
  const [failDuration, setFailDuration] = useState(20);

  const [cacheFailureMode, setCacheFailureMode] = useState<'fail_closed' | 'fail_open'>('fail_closed');

  useEffect(() => {
    if (selectedNode) {
      const data = selectedNode.data as any;
      setLabel(data.label || '');
      const cfg = data.config || {};
      setInstances(cfg.instances || 1);
      setMaxRps(cfg.max_rps || cfg.max_rps_per_instance || 1000);
      setLatencyMs(cfg.base_latency_ms || 20);
      setHitRatio(cfg.hit_ratio || 0.8);
      setReplicas(cfg.replicas || 1);
      setAutoscaling(cfg.autoscaling || false);
      setCacheFailureMode(cfg.cache_failure_mode || 'fail_closed');
    }
  }, [selectedNodeId, selectedNode]);

  if (!selectedNode) {
    return (
      <div className="w-80 bg-slate-950 border-l border-slate-800 p-6 flex flex-col items-center justify-center text-center text-slate-500">
        <Sliders className="w-8 h-8 mb-3 opacity-40 text-slate-400" />
        <p className="text-xs">Select any node on the canvas to configure parameters and schedule failures.</p>
      </div>
    );
  }

  const nodeType = (selectedNode.data as any).type || 'app_server';

  const handleSave = () => {
    updateNodeConfig(
      selectedNode.id,
      {
        instances,
        max_rps: maxRps,
        max_rps_per_instance: maxRps,
        base_latency_ms: latencyMs,
        hit_ratio: hitRatio,
        replicas,
        autoscaling,
        cache_failure_mode: cacheFailureMode,
      },
      label
    );
  };

  const handleAddFailure = () => {
    addFailureScenario({
      node_id: selectedNode.id,
      failure_type: failType,
      start_time: failStart,
      duration: failDuration,
      extra_latency_ms: 150,
      degradation_percent: 50,
    });
  };

  const nodeFailures = failures.filter((f) => f.node_id === selectedNode.id);

  return (
    <div className="w-80 bg-slate-950 border-l border-slate-800 flex flex-col h-full overflow-y-auto p-5 select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Inspector</h3>
        </div>
        <button
          onClick={() => setSelectedNodeId(null)}
          className="text-slate-400 hover:text-slate-200 p-1 rounded hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-5 text-xs">
        {/* Label */}
        <div>
          <label className="block text-slate-400 mb-1 font-semibold">Component Title</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleSave}
            className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-slate-100 focus:outline-none focus:border-cyan-500 font-medium"
          />
        </div>

        {/* Compute Specs */}
        {(nodeType === 'app_server' || nodeType === 'worker') && (
          <>
            <div>
              <div className="flex justify-between mb-1 text-slate-400">
                <span>Instance Count</span>
                <span className="font-bold text-slate-200">{instances}</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                value={instances}
                onChange={(e) => {
                  setInstances(Number(e.target.value));
                  updateNodeConfig(selectedNode.id, { instances: Number(e.target.value) });
                }}
                className="w-full accent-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-900/60">
              <span className="text-slate-300 font-medium">Autoscaling Enabled</span>
              <input
                type="checkbox"
                checked={autoscaling}
                onChange={(e) => {
                  setAutoscaling(e.target.checked);
                  updateNodeConfig(selectedNode.id, { autoscaling: e.target.checked });
                }}
                className="w-4 h-4 accent-cyan-500 rounded"
              />
            </div>
          </>
        )}

        {/* Database Specs */}
        {nodeType === 'sql_db' && (
          <div>
            <div className="flex justify-between mb-1 text-slate-400">
              <span>Read Replicas</span>
              <span className="font-bold text-slate-200">{replicas}</span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              value={replicas}
              onChange={(e) => {
                setReplicas(Number(e.target.value));
                updateNodeConfig(selectedNode.id, { replicas: Number(e.target.value) });
              }}
              className="w-full accent-amber-500"
            />
          </div>
        )}

        {/* Cache Specs */}
        {(nodeType === 'redis' || nodeType === 'cdn' || nodeType === 'memcached') && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1 text-slate-400">
                <span>Cache Hit Ratio Target</span>
                <span className="font-bold text-pink-400">{(hitRatio * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.99"
                step="0.05"
                value={hitRatio}
                onChange={(e) => {
                  setHitRatio(Number(e.target.value));
                  updateNodeConfig(selectedNode.id, { hit_ratio: Number(e.target.value) });
                }}
                className="w-full accent-pink-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Cache Outage Behavior</label>
              <select
                value={cacheFailureMode}
                onChange={(e) => {
                  const mode = e.target.value as 'fail_closed' | 'fail_open';
                  setCacheFailureMode(mode);
                  updateNodeConfig(selectedNode.id, { cache_failure_mode: mode });
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-pink-500 font-medium"
              >
                <option value="fail_closed">Fail Closed (Drop requests on outage)</option>
                <option value="fail_open">Fail Open (Bypass cache to DB on outage)</option>
              </select>
              <p className="text-[10px] text-slate-500 mt-1">
                {cacheFailureMode === 'fail_closed'
                  ? 'Requests drop immediately when cache crashes, protecting downstream DB.'
                  : 'Requests bypass crashed cache and load downstream DB directly.'}
              </p>
            </div>
          </div>
        )}

        {/* Capacity & Base Latency */}
        <div>
          <label className="block text-slate-400 mb-1">Max Capacity (RPS per instance)</label>
          <input
            type="number"
            value={maxRps}
            onChange={(e) => setMaxRps(Number(e.target.value))}
            onBlur={handleSave}
            className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 mb-1">Baseline Latency (ms)</label>
          <input
            type="number"
            value={latencyMs}
            onChange={(e) => setLatencyMs(Number(e.target.value))}
            onBlur={handleSave}
            className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Failure Scenario Injector */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-1.5 text-red-400 font-semibold uppercase text-[11px] tracking-wide">
            <ShieldAlert className="w-4 h-4" /> Inject Chaos Failure
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Failure Type</label>
            <select
              value={failType}
              onChange={(e) => setFailType(e.target.value as any)}
              className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-red-500"
            >
              <option value="crash">Complete Server Crash Outage</option>
              <option value="latency_injection">Network Latency Spike (+150ms)</option>
              <option value="capacity_degradation">Capacity Degradation (-50%)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-400 mb-1">Start (t = sec)</label>
              <input
                type="number"
                value={failStart}
                onChange={(e) => setFailStart(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Duration (sec)</label>
              <input
                type="number"
                value={failDuration}
                onChange={(e) => setFailDuration(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 font-mono"
              />
            </div>
          </div>

          <button
            onClick={handleAddFailure}
            className="w-full bg-red-950/80 hover:bg-red-900 border border-red-700/80 text-red-300 font-semibold py-1.5 rounded flex items-center justify-center gap-1.5 transition-colors"
          >
            <Zap className="w-3.5 h-3.5" /> Schedule Failure Scenario
          </button>

          {nodeFailures.length > 0 && (
            <div className="space-y-1 mt-2">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Failures on Node</span>
              {nodeFailures.map((f, idx) => (
                <div key={idx} className="bg-red-950/40 border border-red-900/60 p-2 rounded text-[11px] text-red-300 flex justify-between">
                  <span>{f.failure_type.replace('_', ' ')}</span>
                  <span className="font-mono text-red-400">t={f.start_time}s..{f.start_time + f.duration}s</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delete Node */}
        <div className="pt-4 border-t border-slate-800">
          <button
            onClick={() => deleteNode(selectedNode.id)}
            className="w-full bg-slate-900 hover:bg-red-950/60 border border-slate-800 hover:border-red-800 text-slate-400 hover:text-red-400 font-medium py-1.5 rounded flex items-center justify-center gap-2 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove Component
          </button>
        </div>
      </div>
    </div>
  );
};
