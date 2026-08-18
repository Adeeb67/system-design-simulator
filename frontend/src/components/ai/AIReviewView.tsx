import React from 'react';
import { Sparkles, ShieldAlert, CheckCircle, AlertOctagon, Flame, DollarSign, Lightbulb, RefreshCw } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getAIReviewApi } from '@/lib/api';

export const AIReviewView: React.FC = () => {
  const aiReview = useStore((s) => s.aiReview);
  const setAiReview = useStore((s) => s.setAiReview);
  const simulationResults = useStore((s) => s.simulationResults);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRefresh = React.useCallback(async () => {
    if (!simulationResults) return;
    setLoading(true);
    setError(null);
    try {
      const graph = {
        nodes: nodes.map((n) => ({ id: n.id, type: (n.data as any).type, position: n.position, data: n.data })),
        edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
      };
      const res = await getAIReviewApi(graph, simulationResults);
      setAiReview(res);
    } catch (err: any) {
      console.error('AI Review Error:', err);
      setError(err.message || 'Failed to generate AI Architecture Review');
    } finally {
      setLoading(false);
    }
  }, [simulationResults, nodes, edges, setAiReview]);

  React.useEffect(() => {
    if (simulationResults && !aiReview && !loading && !error) {
      handleRefresh();
    }
  }, [simulationResults, aiReview, loading, error, handleRefresh]);

  if (!simulationResults) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center select-none">
        <Sparkles className="w-12 h-12 text-purple-600 mb-4 animate-bounce" />
        <h3 className="text-lg font-bold text-slate-300">Run Simulation First</h3>
        <p className="text-sm text-slate-500 max-w-md mt-1">
          AI Architecture Review requires verified simulation metrics to evaluate system behavior accurately.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center select-none">
        <ShieldAlert className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-bold text-slate-200">AI Review Generation Error</h3>
        <p className="text-sm text-amber-400/90 max-w-md mt-1 mb-4">{error}</p>
        <button
          onClick={handleRefresh}
          className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry AI Evaluation
        </button>
      </div>
    );
  }

  if (loading || !aiReview) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center select-none">
        <RefreshCw className="w-10 h-10 text-purple-400 mb-4 animate-spin" />
        <h3 className="text-sm font-bold text-slate-200">Synthesizing Technical AI Architectural Review...</h3>
      </div>
    );
  }

  const rev = aiReview;

  return (
    <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-none">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-purple-950/80 via-slate-900 to-slate-900 border border-purple-800/60 rounded-xl p-6 flex justify-between items-center shadow-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-bold text-white tracking-wide">AI Architectural Evaluation</h3>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">{rev.overview}</p>
        </div>
        <button
          onClick={handleRefresh}
          className="bg-purple-900/60 hover:bg-purple-800 border border-purple-600 text-purple-200 text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Re-evaluate AI
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6 text-xs">
        {/* Strengths & Weaknesses */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-lg">
          <h4 className="font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle className="w-4 h-4" /> Architectural Strengths
          </h4>
          <ul className="space-y-2 text-slate-300">
            {rev.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 bg-slate-950 border border-slate-800 p-2.5 rounded-lg">
                <span className="text-emerald-400 font-bold">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-lg">
          <h4 className="font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
            <AlertOctagon className="w-4 h-4" /> Areas for Improvement
          </h4>
          <ul className="space-y-2 text-slate-300">
            {rev.weaknesses.map((w, i) => (
              <li key={i} className="flex items-start gap-2 bg-slate-950 border border-slate-800 p-2.5 rounded-lg">
                <span className="text-amber-400 font-bold">•</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottleneck Analysis */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2 shadow-lg">
        <h4 className="font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-500" /> Deep Bottleneck Diagnosis
        </h4>
        <p className="text-slate-300 leading-relaxed bg-slate-950 border border-slate-800 p-3.5 rounded-lg">
          {rev.bottleneck_analysis}
        </p>
      </div>

      {/* Recommended Action Items */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-lg">
        <h4 className="font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-cyan-400" /> Prioritized Recommendation Plan
        </h4>
        <div className="grid grid-cols-2 gap-3">
          {rev.recommended_improvements.map((rec, i) => (
            <div key={i} className="bg-slate-950 border border-cyan-900/60 p-3.5 rounded-lg text-slate-200 flex items-start gap-2.5">
              <span className="font-mono font-bold text-cyan-400 text-sm">#{i + 1}</span>
              <span>{rec}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
