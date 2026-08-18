import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, XCircle, ArrowRight, ShieldCheck, Zap, DollarSign } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getChallengesApi } from '@/lib/api';
import { Challenge } from '@/types';

export const ChallengeView: React.FC = () => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const activeChallenge = useStore((s) => s.activeChallenge);
  const setActiveChallenge = useStore((s) => s.setActiveChallenge);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const simulationResults = useStore((s) => s.simulationResults);

  useEffect(() => {
    getChallengesApi().then(setChallenges).catch(console.error);
  }, []);

  const handleSelectChallenge = (c: Challenge) => {
    setActiveChallenge(c);
    setActiveTab('canvas');
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-none">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 border border-amber-800/50 p-6 rounded-xl shadow-2xl flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-400" />
            <h3 className="text-lg font-bold text-white tracking-wide">System Design Challenges</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Test your distributed systems knowledge under strict engineering SLAs (Throughput, P95 Latency, Error Rate, and Monthly Budget limits).
          </p>
        </div>
        {activeChallenge && (
          <div className="bg-amber-950 border border-amber-700/80 px-4 py-2 rounded-lg text-right">
            <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider block">Active Challenge</span>
            <span className="text-xs font-bold text-amber-200">{activeChallenge.title}</span>
          </div>
        )}
      </div>

      {/* Challenge Cards Grid */}
      <div className="grid grid-cols-2 gap-6">
        {challenges.map((c) => {
          const isCurrent = activeChallenge?.id === c.id;

          // Check if current simulation results pass the challenge
          let passed = false;
          if (isCurrent && simulationResults) {
            const reqs = c.requirements;
            const rpsPass = simulationResults.successful_requests / simulationResults.duration_seconds >= reqs.min_rps * 0.8;
            const latPass = simulationResults.overall_p95_latency_ms <= reqs.max_p95_latency_ms;
            const errPass = simulationResults.overall_error_rate_pct <= reqs.max_error_rate_pct;
            const costPass = simulationResults.cost_estimate_monthly_usd <= reqs.max_monthly_budget_usd;
            passed = rpsPass && latPass && errPass && costPass;
          }

          return (
            <div
              key={c.id}
              className={`bg-slate-900 border rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-xl transition-all ${
                isCurrent ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono text-amber-400 uppercase font-semibold">{c.category}</span>
                    <h4 className="text-base font-bold text-slate-100 mt-0.5">{c.title}</h4>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                      c.difficulty === 'Beginner'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : c.difficulty === 'Intermediate'
                        ? 'bg-blue-950 text-blue-300 border-blue-800'
                        : c.difficulty === 'Advanced'
                        ? 'bg-purple-950 text-purple-300 border-purple-800'
                        : 'bg-red-950 text-red-300 border-red-800'
                    }`}
                  >
                    {c.difficulty}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{c.description}</p>

                {/* SLA Specs */}
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-800/80 font-mono">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800 text-slate-300">
                    Target RPS: <strong className="text-slate-100">{c.requirements.min_rps.toLocaleString()}</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800 text-slate-300">
                    Max P95 Latency: <strong className="text-amber-400">&lt; {c.requirements.max_p95_latency_ms}ms</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800 text-slate-300">
                    Max Error Rate: <strong className="text-emerald-400">&le; {c.requirements.max_error_rate_pct}%</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800 text-slate-300">
                    Budget Cap: <strong className="text-purple-400">${c.requirements.max_monthly_budget_usd}/mo</strong>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                {isCurrent && simulationResults ? (
                  passed ? (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded border border-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> PASSED SLA
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-red-400 bg-red-950/80 px-3 py-1 rounded border border-red-700">
                      <XCircle className="w-4 h-4" /> FAILED SLA
                    </span>
                  )
                ) : (
                  <span />
                )}

                <button
                  onClick={() => handleSelectChallenge(c)}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-md"
                >
                  {isCurrent ? 'Continue Design' : 'Accept Challenge'} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
