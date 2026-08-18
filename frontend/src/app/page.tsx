'use client';

import React, { useEffect, useCallback } from 'react';
import { ReactFlowProvider, ReactFlow, Controls, Background, BackgroundVariant, MiniMap, Panel } from '@xyflow/react';
import { Header } from '@/components/canvas/Header';
import { Palette } from '@/components/canvas/Palette';
import { Inspector } from '@/components/config/Inspector';
import { CustomNode } from '@/components/canvas/CustomNode';
import { CanvasToolbar } from '@/components/canvas/CanvasToolbar';
import { ValidationPanel } from '@/components/canvas/ValidationPanel';
import { ObservabilityDashboard } from '@/components/dashboard/ObservabilityDashboard';
import { AIReviewView } from '@/components/ai/AIReviewView';
import { ChallengeView } from '@/components/challenges/ChallengeView';
import { CostView } from '@/components/cost/CostView';
import { CompareView } from '@/components/compare/CompareView';
import { useStore } from '@/store/useStore';

import { isNodeSpof } from '@/lib/spof';

const nodeTypes = {
  customNode: CustomNode,
};

export default function Home() {
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const onNodesChange = useStore((s) => s.onNodesChange);
  const onEdgesChange = useStore((s) => s.onEdgesChange);
  const onConnect = useStore((s) => s.onConnect);
  const addNode = useStore((s) => s.addNode);
  const setSelectedNodeId = useStore((s) => s.setSelectedNodeId);
  const activeTab = useStore((s) => s.activeTab);
  const spofNodeIds = useStore((s) => s.spofNodeIds);
  const isSimulating = useStore((s) => s.isSimulating);

  const handleAddNodeFromPalette = useCallback((type: string, label: string) => {
    const id = `${type}-${Date.now().toString().slice(-5)}`;
    const newNode = {
      id,
      type: 'customNode',
      position: { x: 320 + Math.random() * 120, y: 140 + Math.random() * 120 },
      data: { label, type, config: {} },
    };
    addNode(newNode);
  }, [addNode]);

  // Node color for minimap — highlight SPOFs in red
  const nodeColor = useCallback((node: any) => {
    if (isNodeSpof(node.id, nodes, spofNodeIds)) return '#ef4444';
    const typeColorMap: Record<string, string> = {
      client: '#38bdf8',
      cdn: '#a78bfa',
      load_balancer: '#22d3ee',
      app_server: '#34d399',
      redis: '#f97316',
      sql_db: '#60a5fa',
      nosql_db: '#f472b6',
      message_queue: '#fbbf24',
      api_gateway: '#2dd4bf',
      microservice: '#818cf8',
      object_storage: '#fb923c',
      search: '#a3e635',
    };
    return typeColorMap[(node.data as any)?.type] || '#475569';
  }, [spofNodeIds, nodes]);

  return (
    <ReactFlowProvider>
      <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
        {/* Top Navigation Header */}
        <Header />

        {/* Main Workspace */}
        <div className="flex flex-1 relative overflow-hidden">
          {activeTab === 'canvas' && (
            <>
              {/* Component Palette */}
              <Palette onAddNode={handleAddNodeFromPalette} />

              {/* Interactive Canvas */}
              <div className="flex-1 h-full relative">
                {/* Simulating overlay */}
                {isSimulating && (
                  <div className="absolute inset-0 z-10 bg-slate-950/30 backdrop-blur-[1px] pointer-events-none flex items-center justify-center">
                    <div className="flex items-center gap-3 bg-slate-950/95 border border-cyan-800/60 rounded-2xl px-6 py-4 shadow-2xl">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full border-2 border-cyan-900" />
                        <div className="absolute inset-0 w-8 h-8 rounded-full border-2 border-transparent border-t-cyan-400 animate-spin" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-cyan-400">Simulation Engine Running</p>
                        <p className="text-xs text-slate-400">Processing deterministic analysis…</p>
                      </div>
                    </div>
                  </div>
                )}

                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={onConnect}
                  nodeTypes={nodeTypes}
                  onNodeClick={(_, node) => setSelectedNodeId(node.id)}
                  onPaneClick={() => setSelectedNodeId(null)}
                  fitView
                  fitViewOptions={{ padding: 0.15 }}
                  snapToGrid
                  snapGrid={[15, 15]}
                  defaultEdgeOptions={{
                    animated: true,
                    style: { strokeWidth: 2, stroke: '#38bdf8' },
                  }}
                  className="bg-[#070c14]"
                  deleteKeyCode="Delete"
                  proOptions={{ hideAttribution: true }}
                >
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1.5}
                    color="#1a2440"
                  />
                  <Controls
                    className="!bg-slate-900/90 !border-slate-700/80 !rounded-xl !shadow-xl"
                    showInteractive={false}
                  />
                  <MiniMap
                    nodeColor={nodeColor}
                    className="!bg-slate-950/95 !border !border-slate-800 !rounded-xl overflow-hidden"
                    maskColor="rgba(7, 12, 20, 0.7)"
                    style={{ bottom: 80, right: 16, width: 140, height: 90 }}
                  />
                </ReactFlow>

                {/* Canvas Toolbar (Undo/Redo, Import, etc.) */}
                <CanvasToolbar />

                {/* Validation Issues Panel */}
                <ValidationPanel />
              </div>

              {/* Inspector Sidebar */}
              <Inspector />
            </>
          )}

          {activeTab === 'dashboard' && (
            <div className="flex-1 h-full overflow-hidden">
              <ObservabilityDashboard />
            </div>
          )}

          {activeTab === 'ai_review' && (
            <div className="flex-1 h-full overflow-hidden">
              <AIReviewView />
            </div>
          )}

          {activeTab === 'challenges' && (
            <div className="flex-1 h-full overflow-hidden">
              <ChallengeView />
            </div>
          )}

          {activeTab === 'cost' && (
            <div className="flex-1 h-full overflow-hidden">
              <CostView />
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="flex-1 h-full overflow-hidden">
              <CompareView />
            </div>
          )}
        </div>
      </div>
    </ReactFlowProvider>
  );
}
