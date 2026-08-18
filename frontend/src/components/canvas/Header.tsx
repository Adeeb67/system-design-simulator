import React, { useState, useEffect } from 'react';
import {
  Play, CheckCircle2, Sparkles, BarChart3, Layout, Award, DollarSign,
  RotateCcw, Download, Sliders, Cpu, GitCompare, Loader2, AlertTriangle, BookOpen
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { runSimulationApi, validateGraphApi, getAIReviewApi } from '@/lib/api';
import { filterSpofNodeIds } from '@/lib/spof';

export const Header: React.FC = () => {
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const trafficConfig = useStore((s) => s.trafficConfig);
  const setTrafficConfig = useStore((s) => s.setTrafficConfig);
  const failures = useStore((s) => s.failures);
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const setIsSimulating = useStore((s) => s.setIsSimulating);
  const isSimulating = useStore((s) => s.isSimulating);
  const setSimulationProgress = useStore((s) => s.setSimulationProgress);
  const simulationProgress = useStore((s) => s.simulationProgress);
  const setSimulationResults = useStore((s) => s.setSimulationResults);
  const setAiReview = useStore((s) => s.setAiReview);
  const setValidationInfo = useStore((s) => s.setValidationInfo);
  const simulationResults = useStore((s) => s.simulationResults);
  const loadSampleArchitecture = useStore((s) => s.loadSampleArchitecture);
  const validationWarnings = useStore((s) => s.validationWarnings);
  const spofNodeIds = useStore((s) => s.spofNodeIds);
  const activeChallenge = useStore((s) => s.activeChallenge);

  const [projectTitle, setProjectTitle] = useState('My Scalable Microservices Architecture');
  const [showTrafficModal, setShowTrafficModal] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  // Keyboard shortcuts for undo/redo
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const buildGraph = () => ({
    nodes: nodes.map((n) => ({ id: n.id, type: (n.data as any).type, position: n.position, data: n.data })),
    edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
  });

  const handleValidate = async () => {
    setIsValidating(true);
    try {
      const res = await validateGraphApi(buildGraph());
      setValidationInfo(res.warnings, res.spof_node_ids, res.spof_details);
    } catch (err) {
      console.error(err);
    } finally {
      setIsValidating(false);
    }
  };

  const handleRunSimulation = async () => {
    setSimError(null);
    setIsSimulating(true);
    setSimulationProgress(5);

    // Animate progress while waiting for API
    const progressInterval = setInterval(() => {
      setSimulationProgress((prev) => Math.min(prev + Math.random() * 12, 88));
    }, 300);

    try {
      const graph = buildGraph();
      const res = await runSimulationApi(graph, trafficConfig, failures);
      clearInterval(progressInterval);
      setSimulationProgress(100);
      setSimulationResults(res);
      setValidationInfo(res.validation_warnings, res.spof_node_ids, res.spof_details);

      // Trigger AI review in background
      getAIReviewApi(graph, res).then((aiRes) => setAiReview(aiRes)).catch(console.error);

      setTimeout(() => {
        setSimulationProgress(0);
        setActiveTab('dashboard');
      }, 600);
    } catch (err: any) {
      clearInterval(progressInterval);
      setSimulationProgress(0);
      setSimError(err.message || 'Simulation failed');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleExportJson = () => {
    const exportData = {
      title: projectTitle,
      nodes: nodes.map((n) => ({ id: n.id, type: (n.data as any).type, position: n.position, data: n.data })),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
      trafficConfig,
      failures,
      simulationScore: simulationResults?.score.total_score,
    };
    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSpofNodeIds = filterSpofNodeIds(spofNodeIds, nodes);
  const totalIssues = validationWarnings.length + activeSpofNodeIds.length;

  return (
    <header className="relative bg-slate-950 border-b border-slate-800 select-none">
      {/* Simulation Progress Bar */}
      {isSimulating && simulationProgress > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-800 z-50">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300 shadow-lg shadow-cyan-500/50"
            style={{ width: `${simulationProgress}%` }}
          />
        </div>
      )}

      <div className="h-16 px-4 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="p-2 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-lg shadow-lg shadow-cyan-500/20">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div className="hidden lg:block">
            <h1 className="text-sm font-bold text-white tracking-wide leading-none">SYSTEM DESIGN SIMULATOR</h1>
            <span className="text-[10px] font-mono text-cyan-400">ENGINEERING SIMULATION CORE</span>
          </div>

          <div className="h-6 w-px bg-slate-800 mx-1" />

          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            className="bg-transparent text-sm font-semibold text-slate-200 focus:outline-none focus:border-b border-cyan-500 px-1 py-0.5 w-48 truncate"
          />
        </div>

        {/* Center View Tabs */}
        <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-800 gap-0.5">
          {[
            { id: 'canvas', label: 'Canvas', icon: Layout, color: 'bg-cyan-500 text-slate-950' },
            { id: 'dashboard', label: 'Metrics', icon: BarChart3, color: 'bg-cyan-500 text-slate-950' },
            { id: 'ai_review', label: 'AI Review', icon: Sparkles, color: 'bg-purple-500 text-white' },
            { id: 'challenges', label: 'Challenges', icon: Award, color: 'bg-amber-500 text-slate-950' },
            { id: 'cost', label: 'Cost', icon: DollarSign, color: 'bg-emerald-500 text-slate-950' },
            { id: 'compare', label: 'Compare', icon: GitCompare, color: 'bg-blue-500 text-slate-950' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive ? `${tab.color} shadow-md` : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Active challenge badge */}
          {activeChallenge && (
            <div className="hidden lg:flex items-center gap-1.5 bg-amber-950/80 border border-amber-700/60 rounded-lg px-2.5 py-1.5 text-xs">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-200 font-medium truncate max-w-32">{activeChallenge.title}</span>
            </div>
          )}

          {/* Error message */}
          {simError && (
            <div className="hidden lg:flex items-center gap-1.5 bg-red-950/80 border border-red-800/60 rounded-lg px-2.5 py-1.5 text-xs">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="text-red-300 truncate max-w-36">{simError}</span>
            </div>
          )}

          {/* Traffic Config */}
          <button
            onClick={() => setShowTrafficModal(!showTrafficModal)}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline capitalize">{trafficConfig.pattern}</span>
            <span className="font-mono text-cyan-400">{trafficConfig.peak_rps.toLocaleString()} RPS</span>
          </button>

          {/* Validate */}
          <button
            onClick={handleValidate}
            disabled={isValidating}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              totalIssues > 0
                ? 'bg-amber-950/60 border-amber-700/60 text-amber-300 hover:bg-amber-950'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {isValidating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            ) : (
              <CheckCircle2 className={`w-3.5 h-3.5 ${totalIssues > 0 ? 'text-amber-400' : 'text-emerald-400'}`} />
            )}
            <span className="hidden md:inline">
              {totalIssues > 0 ? `${totalIssues} Issue${totalIssues > 1 ? 's' : ''}` : 'Validate'}
            </span>
          </button>

          {/* Simulate – Primary CTA */}
          <button
            onClick={handleRunSimulation}
            disabled={isSimulating}
            className={`flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold px-4 py-1.5 rounded-lg text-xs shadow-lg shadow-cyan-500/25 transition-all ${
              isSimulating ? 'opacity-70 cursor-not-allowed' : 'hover:scale-[1.03]'
            }`}
          >
            {isSimulating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            {isSimulating ? 'SIMULATING...' : 'SIMULATE'}
          </button>

          {/* Utility buttons */}
          <div className="flex items-center gap-0.5 pl-2 border-l border-slate-800">
            <button
              onClick={handleExportJson}
              title="Export JSON"
              className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-900 transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={loadSampleArchitecture}
              title="Reset to Sample Architecture"
              className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-900 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Traffic Model Modal */}
      {showTrafficModal && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowTrafficModal(false)} />
          <div className="absolute top-16 right-44 z-50 w-80 bg-slate-900 border border-slate-700 rounded-xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Traffic Model Configuration</h4>
              <button onClick={() => setShowTrafficModal(false)} className="text-slate-500 hover:text-slate-300 text-lg leading-none">×</button>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Pattern</label>
              <select
                value={trafficConfig.pattern}
                onChange={(e) => setTrafficConfig({ ...trafficConfig, pattern: e.target.value as any })}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="constant">Constant Load</option>
                <option value="ramp">Linear Ramp Up</option>
                <option value="spike">Sudden Traffic Spike</option>
                <option value="wave">Sinusoidal Wave</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Baseline RPS', key: 'base_rps', value: trafficConfig.base_rps },
                { label: 'Peak RPS', key: 'peak_rps', value: trafficConfig.peak_rps },
                { label: 'Duration (s)', key: 'duration_seconds', value: trafficConfig.duration_seconds },
                { label: 'Spike Start (s)', key: 'spike_start_second', value: trafficConfig.spike_start_second || 20 },
              ].map(({ label, key, value }) => (
                <div key={key}>
                  <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setTrafficConfig({ ...trafficConfig, [key]: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono"
                  />
                </div>
              ))}
            </div>

            {/* Traffic preview description */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-400">
              {trafficConfig.pattern === 'constant' && `Steady load at ${trafficConfig.base_rps.toLocaleString()} RPS for ${trafficConfig.duration_seconds}s`}
              {trafficConfig.pattern === 'ramp' && `Ramping from ${trafficConfig.base_rps.toLocaleString()} → ${trafficConfig.peak_rps.toLocaleString()} RPS over ${trafficConfig.duration_seconds}s`}
              {trafficConfig.pattern === 'spike' && `Normal ${trafficConfig.base_rps.toLocaleString()} RPS, then spike to ${trafficConfig.peak_rps.toLocaleString()} RPS at t=${trafficConfig.spike_start_second}s`}
              {trafficConfig.pattern === 'wave' && `Sinusoidal traffic cycling between ${trafficConfig.base_rps.toLocaleString()} and ${trafficConfig.peak_rps.toLocaleString()} RPS`}
            </div>

            <button
              onClick={() => setShowTrafficModal(false)}
              className="w-full bg-cyan-500 text-slate-950 font-bold py-1.5 rounded text-xs hover:bg-cyan-400 transition-colors"
            >
              Apply Configuration
            </button>
          </div>
        </>
      )}
    </header>
  );
};
