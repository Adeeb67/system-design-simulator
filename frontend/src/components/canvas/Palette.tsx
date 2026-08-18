import React from 'react';
import { Cpu, Cloud, Database, Server, Boxes, Hexagon } from 'lucide-react';
import { useStore } from '@/store/useStore';

// Define component palette entries and icons
const COMPONENTS = [
  { type: 'client', label: 'Client', icon: Cpu },
  { type: 'cdn', label: 'CDN', icon: Cloud },
  { type: 'load_balancer', label: 'Load Balancer', icon: Server },
  { type: 'app_server', label: 'App Server', icon: Boxes },
  { type: 'redis', label: 'Redis Cache', icon: Hexagon },
  { type: 'sql_db', label: 'PostgreSQL', icon: Database },
];

export const Palette: React.FC<{ onAddNode: (type: string, label: string) => void }> = ({ onAddNode }) => {
  return (
    <aside className="w-56 bg-slate-900/95 border-r border-slate-800 p-4 overflow-y-auto hidden xl:block">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Component Palette</h3>
      <ul className="space-y-2">
        {COMPONENTS.map((c) => {
          const Icon = c.icon;
          return (
            <li key={c.type}>
              <button
                onClick={() => onAddNode(c.type, c.label)}
                className="flex items-center gap-2 w-full px-2 py-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              >
                <Icon className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-sm font-medium capitalize">{c.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 border-t border-slate-800 pt-4">
        <p className="text-[10px] text-slate-500">Drag from the palette onto the canvas or click to add a node.</p>
      </div>
    </aside>
  );
};
