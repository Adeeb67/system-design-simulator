import React from 'react';
import { AlertTriangle, X, ShieldAlert } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { filterSpofDetails, filterSpofNodeIds } from '@/lib/spof';

export const ValidationPanel: React.FC = () => {
  const validationWarnings = useStore((s) => s.validationWarnings);
  const spofNodeIds = useStore((s) => s.spofNodeIds);
  const spofDetails = useStore((s) => s.spofDetails);
  const nodes = useStore((s) => s.nodes);
  const setValidationInfo = useStore((s) => s.setValidationInfo);

  const activeSpofDetails = filterSpofDetails(spofDetails, nodes);
  const activeSpofNodeIds = filterSpofNodeIds(spofNodeIds, nodes);

  const total = validationWarnings.length + (activeSpofDetails.length || activeSpofNodeIds.length);

  if (total === 0) return null;

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[600px] max-w-[90vw] select-none animate-fadeIn">
      <div className="bg-slate-950/95 backdrop-blur-md border border-amber-700/60 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-amber-950/40 border-b border-amber-800/50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              {total} Architecture Issue{total > 1 ? 's' : ''} Detected
            </span>
          </div>
          <button
            onClick={() => setValidationInfo([], [], [])}
            className="text-slate-500 hover:text-slate-200 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Issues List */}
        <div className="px-4 py-3 space-y-2 max-h-48 overflow-y-auto">
          {validationWarnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-200/90">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}

          {activeSpofDetails && activeSpofDetails.length > 0 ? (
            activeSpofDetails.map((item, i) => (
              <div key={`spof-${i}`} className="flex items-start gap-2 text-xs text-red-300/90">
                <ShieldAlert className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                <span>
                  <strong className="text-red-400">{item.node_name}</strong> is a Single Point of Failure — {item.reason}
                </span>
              </div>
            ))
          ) : (
            activeSpofNodeIds.map((id, i) => {
              const nodeLabel = (nodes.find((n) => n.id === id)?.data as any)?.label || id;
              return (
                <div key={`spof-id-${i}`} className="flex items-start gap-2 text-xs text-red-300/90">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                  <span>
                    <strong className="text-red-400">{nodeLabel}</strong> is a Single Point of Failure — single non-redundant component on critical data path.
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
