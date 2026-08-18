import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import {
  Globe, Shield, Cpu, Database, Zap, MessageSquare, Search,
  Activity, AlertTriangle, AlertOctagon, Flame, Server, Layers
} from 'lucide-react';
import { useStore } from '@/store/useStore';

const ICON_MAP: Record<string, any> = {
  client: Globe,
  dns: Globe,
  cdn: Layers,
  load_balancer: Shield,
  api_gateway: Shield,
  app_server: Cpu,
  worker: Server,
  serverless: Zap,
  redis: Zap,
  memcached: Zap,
  sql_db: Database,
  nosql_db: Database,
  kafka: MessageSquare,
  elasticsearch: Search,
  observability: Activity,
};

const CATEGORY_COLORS: Record<string, string> = {
  client: 'border-blue-500/50 bg-blue-950/30 text-blue-400',
  networking: 'border-purple-500/50 bg-purple-950/30 text-purple-400',
  compute: 'border-emerald-500/50 bg-emerald-950/30 text-emerald-400',
  storage: 'border-amber-500/50 bg-amber-950/30 text-amber-400',
  cache: 'border-pink-500/50 bg-pink-950/30 text-pink-400',
  messaging: 'border-cyan-500/50 bg-cyan-950/30 text-cyan-400',
  search: 'border-indigo-500/50 bg-indigo-950/30 text-indigo-400',
  observability: 'border-slate-500/50 bg-slate-950/30 text-slate-400',
};

export const CustomNode = memo(({ id, data, selected }: NodeProps) => {
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useStore((s) => s.setSelectedNodeId);
  const simulationResults = useStore((s) => s.simulationResults);
  const currentTimeStep = useStore((s) => s.currentTimeStep);
  const spofNodeIds = useStore((s) => s.spofNodeIds);

  const nodeType = (data as any).type || 'app_server';
  const label = (data as any).label || 'Component';
  const config = (data as any).config || {};
  const IconComponent = ICON_MAP[nodeType] || Server;

  // Extract live metrics if simulation has run
  let nodePerf = simulationResults?.node_performances.find((np) => np.node_id === id);
  let status = nodePerf?.status || 'healthy';
  let isBottleneck = nodePerf?.is_bottleneck || false;

  // Guard SPOF badge: only show if the node is in spofNodeIds AND lacks tier redundancy
  const instances = Number(config.instances) || 1;
  const autoscaling = Boolean(config.autoscaling);
  const replicas = Number(config.replicas) || 1;
  const hasRedundancy = (instances > 1) || autoscaling || (replicas > 1);

  let isSpof = spofNodeIds.includes(id) && !hasRedundancy;

  // Live timeline step metric if playing timeline
  let liveCpu = nodePerf?.avg_cpu_util || 0;
  let liveMem = nodePerf?.avg_mem_util || 0;

  const isSelected = selected || selectedNodeId === id;

  const getStatusBadge = () => {
    if (status === 'failed') return <span className="text-[10px] bg-red-900/80 text-red-300 font-bold px-1.5 py-0.5 rounded border border-red-500 animate-pulse">FAILED</span>;
    if (status === 'overloaded') return <span className="text-[10px] bg-orange-900/80 text-orange-300 font-bold px-1.5 py-0.5 rounded border border-orange-500 animate-pulse">OVERLOADED</span>;
    if (status === 'warning') return <span className="text-[10px] bg-amber-900/80 text-amber-300 font-semibold px-1.5 py-0.5 rounded border border-amber-500">WARNING</span>;
    return <span className="text-[10px] bg-emerald-950 text-emerald-400 font-mono px-1.5 py-0.5 rounded border border-emerald-800/60">HEALTHY</span>;
  };

  return (
    <div
      onClick={() => setSelectedNodeId(id)}
      className={`relative min-w-[200px] rounded-xl border-2 backdrop-blur-md transition-all duration-200 shadow-xl ${
        isSelected
          ? 'border-cyan-400 ring-4 ring-cyan-500/20 bg-slate-900/95 scale-105'
          : 'border-slate-800 bg-slate-950/90 hover:border-slate-700'
      }`}
    >
      {/* Top Handle Connector */}
      <Handle type="target" position={Position.Top} className="!bg-cyan-400 !w-3 !h-3 !-top-2" />

      {/* Header Bar */}
      <div className="p-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg border ${CATEGORY_COLORS[nodeType] || CATEGORY_COLORS.compute}`}>
            <IconComponent className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-100 leading-tight">{label}</h4>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{nodeType.replace('_', ' ')}</span>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-col items-end gap-1">
          {getStatusBadge()}
          {isSpof && (
            <span className="flex items-center gap-0.5 text-[9px] bg-red-950 text-red-400 px-1 py-0.5 rounded border border-red-800" title="Single Point of Failure">
              <AlertTriangle className="w-2.5 h-2.5" /> SPOF
            </span>
          )}
          {isBottleneck && (
            <span className="flex items-center gap-0.5 text-[9px] bg-amber-950 text-amber-300 px-1 py-0.5 rounded border border-amber-600 animate-pulse" title="System Bottleneck">
              <Flame className="w-2.5 h-2.5 text-amber-400" /> BOTTLENECK
            </span>
          )}
        </div>
      </div>

      {/* Body Config Summary */}
      <div className="p-3 text-[11px] space-y-1.5 text-slate-300">
        {nodeType === 'app_server' && (
          <div className="flex justify-between text-slate-400">
            <span>Instances: <strong className="text-slate-100">{config.instances || 3}</strong></span>
            <span>Autoscale: <strong className="text-emerald-400">{config.autoscaling ? 'ON' : 'OFF'}</strong></span>
          </div>
        )}
        {nodeType === 'sql_db' && (
          <div className="flex justify-between text-slate-400">
            <span>Replicas: <strong className="text-slate-100">{config.replicas || 2}</strong></span>
            <span>Read Cap: <strong className="text-amber-400">{config.read_capacity_rps || 5000} req/s</strong></span>
          </div>
        )}
        {nodeType === 'redis' && (
          <div className="flex justify-between text-slate-400">
            <span>Cache Hit: <strong className="text-pink-400">{((config.hit_ratio || 0.85) * 100).toFixed(0)}%</strong></span>
          </div>
        )}

        {/* Resource Saturation Bars when simulation results are present */}
        {simulationResults && (
          <div className="pt-2 border-t border-slate-800/80 space-y-1">
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>CPU: {liveCpu.toFixed(0)}%</span>
              <span>RAM: {liveMem.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
              <div
                className={`h-full transition-all duration-300 ${
                  liveCpu > 90 ? 'bg-red-500' : liveCpu > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, liveCpu)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Handle Connector */}
      <Handle type="source" position={Position.Bottom} className="!bg-cyan-400 !w-3 !h-3 !-bottom-2" />
    </div>
  );
});

CustomNode.displayName = 'CustomNode';
