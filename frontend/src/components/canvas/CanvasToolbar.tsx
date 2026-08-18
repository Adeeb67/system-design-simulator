import React, { useRef } from 'react';
import {
  Undo2, Redo2, Trash2, UploadCloud, ZapOff, AlertTriangle, Info, CheckCircle2, Save
} from 'lucide-react';
import { useStore } from '@/store/useStore';

import { filterSpofNodeIds } from '@/lib/spof';

export const CanvasToolbar: React.FC = () => {
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const historyIndex = useStore((s) => s.historyIndex);
  const history = useStore((s) => s.history);
  const resetCanvas = useStore((s) => s.resetCanvas);
  const clearFailures = useStore((s) => s.clearFailures);
  const failures = useStore((s) => s.failures);
  const importArchitecture = useStore((s) => s.importArchitecture);
  const saveSnapshot = useStore((s) => s.saveSnapshot);
  const simulationResults = useStore((s) => s.simulationResults);
  const validationWarnings = useStore((s) => s.validationWarnings);
  const spofNodeIds = useStore((s) => s.spofNodeIds);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        const importedNodes = data.nodes || [];
        const importedEdges = data.edges || [];
        importArchitecture(importedNodes, importedEdges);
      } catch (err) {
        alert('Invalid JSON file. Could not import architecture.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeSpofNodeIds = filterSpofNodeIds(spofNodeIds, nodes);
  const totalIssues = validationWarnings.length + activeSpofNodeIds.length;
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 select-none">
      {/* Canvas Stats Bar */}
      <div className="flex items-center gap-3 bg-slate-950/95 backdrop-blur-sm border border-slate-800 rounded-xl px-4 py-2 shadow-2xl text-xs">
        <span className="text-slate-400 font-mono">
          <strong className="text-slate-200">{nodes.length}</strong> nodes &nbsp;·&nbsp;
          <strong className="text-slate-200">{edges.length}</strong> edges
        </span>

        <div className="w-px h-4 bg-slate-800" />

        {/* Undo/Redo */}
        <button
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-slate-800" />

        {/* Import JSON */}
        <button
          onClick={() => fileInputRef.current?.click()}
          title="Import JSON Architecture"
          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-colors"
        >
          <UploadCloud className="w-3.5 h-3.5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleImportJson}
          className="hidden"
        />

        {/* Save Snapshot */}
        <button
          onClick={() => saveSnapshot(`Snapshot @ ${new Date().toLocaleTimeString()}`)}
          title="Save Architecture Snapshot"
          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
        </button>

        {/* Clear Failures */}
        {failures.length > 0 && (
          <>
            <div className="w-px h-4 bg-slate-800" />
            <button
              onClick={clearFailures}
              title="Clear All Failure Scenarios"
              className="flex items-center gap-1 p-1.5 rounded-lg text-orange-400 hover:text-orange-300 hover:bg-orange-950/40 border border-orange-900/50 transition-colors"
            >
              <ZapOff className="w-3.5 h-3.5" />
              <span className="text-[11px] font-bold">{failures.length} failure{failures.length > 1 ? 's' : ''}</span>
            </button>
          </>
        )}

        {/* Clear Canvas */}
        <div className="w-px h-4 bg-slate-800" />
        <button
          onClick={() => { if (confirm('Clear canvas? This will remove all components.')) resetCanvas(); }}
          title="Clear Canvas"
          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/30 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Validation Issues Badge */}
      {totalIssues > 0 && (
        <div className="flex items-center gap-1.5 bg-amber-950/90 backdrop-blur-sm border border-amber-700/80 rounded-xl px-3 py-2 shadow-xl text-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-amber-300 font-semibold">{totalIssues} issue{totalIssues > 1 ? 's' : ''}</span>
          <span className="text-amber-500">detected</span>
        </div>
      )}

      {/* All clear badge */}
      {totalIssues === 0 && simulationResults && (
        <div className="flex items-center gap-1.5 bg-emerald-950/80 backdrop-blur-sm border border-emerald-800/60 rounded-xl px-3 py-2 shadow-xl text-xs">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-emerald-300 font-semibold">Score: {simulationResults.score.total_score}/100</span>
        </div>
      )}
    </div>
  );
};
