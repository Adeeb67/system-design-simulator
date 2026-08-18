import React, { useState } from 'react';
import { DollarSign, Server, Database, Zap, Layers, Cpu, Check } from 'lucide-react';
import { useStore } from '@/store/useStore';

export const CostView: React.FC = () => {
  const simulationResults = useStore((s) => s.simulationResults);
  const nodes = useStore((s) => s.nodes);

  const [provider, setProvider] = useState<'aws' | 'gcp' | 'azure'>('aws');

  if (!simulationResults) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center select-none">
        <DollarSign className="w-12 h-12 text-emerald-600 mb-4 animate-pulse" />
        <h3 className="text-lg font-bold text-slate-300">Run Simulation to Calculate Infrastructure Cost</h3>
        <p className="text-sm text-slate-500 max-w-md mt-1">
          Cloud cost estimates are derived from component counts, instance sizing, database replicas, and workload bandwidth.
        </p>
      </div>
    );
  }

  const baseMonthly = simulationResults.cost_estimate_monthly_usd;
  const multiplier = provider === 'aws' ? 1.0 : provider === 'gcp' ? 0.92 : 0.96;
  const totalCost = baseMonthly * multiplier;

  return (
    <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-none">
      {/* Provider Selector & Summary */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-800/60 p-6 rounded-xl shadow-2xl flex justify-between items-center">
        <div>
          <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-wider">Cloud Infrastructure Cost Abstraction</span>
          <h3 className="text-2xl font-extrabold text-white mt-0.5">${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-slate-400">/ month</span></h3>
          <p className="text-xs text-slate-400 mt-1">Estimated monthly bill across compute, database storage, bandwidth, and caching tiers.</p>
        </div>

        <div className="flex items-center bg-slate-950 p-1.5 rounded-xl border border-slate-800 gap-1 text-xs font-bold">
          <button
            onClick={() => setProvider('aws')}
            className={`px-3 py-1.5 rounded-lg transition-all ${provider === 'aws' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            AWS
          </button>
          <button
            onClick={() => setProvider('gcp')}
            className={`px-3 py-1.5 rounded-lg transition-all ${provider === 'gcp' ? 'bg-blue-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Google Cloud (GCP)
          </button>
          <button
            onClick={() => setProvider('azure')}
            className={`px-3 py-1.5 rounded-lg transition-all ${provider === 'azure' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Microsoft Azure
          </button>
        </div>
      </div>

      {/* Component Cost Breakdown Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 text-xs">
        <h4 className="font-bold text-slate-200 uppercase tracking-wider">Infrastructure Component Line Items</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-3">Component Label</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Configuration</th>
                <th className="pb-3 text-right">Est. Monthly Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 font-mono">
              {nodes.map((n) => {
                const cfg = (n.data as any).config || {};
                const ntype = (n.data as any).type || 'compute';
                let est = 25.0 * multiplier;
                if (ntype === 'app_server') est = 30.0 * (cfg.instances || 1) * multiplier;
                if (ntype === 'sql_db') est = 90.0 * (1 + (cfg.replicas || 1)) * multiplier;
                if (ntype === 'redis') est = 45.0 * multiplier;

                return (
                  <tr key={n.id} className="hover:bg-slate-950/50">
                    <td className="py-3 font-sans font-medium text-slate-100">{(n.data as any).label}</td>
                    <td className="py-3 uppercase text-[10px] text-slate-400">{ntype}</td>
                    <td className="py-3 font-sans text-slate-400">
                      {ntype === 'app_server' && `${cfg.instances || 1} instance(s)`}
                      {ntype === 'sql_db' && `${cfg.replicas || 1} replica(s)`}
                      {ntype === 'redis' && `${((cfg.hit_ratio || 0.8) * 100).toFixed(0)}% target hit ratio`}
                      {!['app_server', 'sql_db', 'redis'].includes(ntype) && 'Standard tier'}
                    </td>
                    <td className="py-3 text-right font-bold text-emerald-400">${est.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
