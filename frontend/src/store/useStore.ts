// Zustand store with undo/redo history support
import { create } from 'zustand';
import { Node, Edge, addEdge, Connection, applyNodeChanges, applyEdgeChanges, NodeChange, EdgeChange } from '@xyflow/react';
import { TrafficConfig, FailureScenario, SimulationResponse, AIReviewResponse, Challenge, User, SPOFDetail } from '@/types';
import { filterSpofNodeIds, filterSpofDetails } from '@/lib/spof';

interface HistoryEntry {
  nodes: Node[];
  edges: Edge[];
}

interface State {
  user: User | null;
  token: string | null;
  setUser: (user: User | null, token: string | null) => void;

  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;

  // Undo/redo
  history: HistoryEntry[];
  historyIndex: number;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  addNode: (node: Node) => void;
  updateNodeConfig: (nodeId: string, configUpdates: Record<string, any>, newLabel?: string) => void;
  deleteNode: (nodeId: string) => void;

  trafficConfig: TrafficConfig;
  setTrafficConfig: (config: TrafficConfig) => void;

  failures: FailureScenario[];
  addFailureScenario: (failure: FailureScenario) => void;
  removeFailureScenario: (index: number) => void;
  clearFailures: () => void;

  activeTab: 'canvas' | 'dashboard' | 'ai_review' | 'challenges' | 'cost' | 'compare';
  setActiveTab: (tab: 'canvas' | 'dashboard' | 'ai_review' | 'challenges' | 'cost' | 'compare') => void;

  isSimulating: boolean;
  setIsSimulating: (sim: boolean) => void;
  simulationProgress: number;
  setSimulationProgress: (p: number | ((prev: number) => number)) => void;
  currentTimeStep: number;
  setCurrentTimeStep: (t: number) => void;

  simulationResults: SimulationResponse | null;
  setSimulationResults: (res: SimulationResponse | null) => void;

  aiReview: AIReviewResponse | null;
  setAiReview: (rev: AIReviewResponse | null) => void;

  activeChallenge: Challenge | null;
  setActiveChallenge: (challenge: Challenge | null) => void;

  snapshots: Array<{ id: string; name: string; timestamp: string; architecture: any; simulationResults: SimulationResponse | null; score?: number }>;
  saveSnapshot: (name: string) => void;
  deleteSnapshot: (id: string) => void;

  validationWarnings: string[];
  spofNodeIds: string[];
  spofDetails: SPOFDetail[];
  setValidationInfo: (warnings: string[], spofs: string[], details?: SPOFDetail[]) => void;

  resetCanvas: () => void;
  loadSampleArchitecture: () => void;
  importArchitecture: (nodes: Node[], edges: Edge[]) => void;
}

const DEFAULT_TRAFFIC: TrafficConfig = {
  pattern: 'spike',
  base_rps: 1000,
  peak_rps: 15000,
  duration_seconds: 60,
  spike_start_second: 20,
  spike_duration_seconds: 15,
};

const INITIAL_NODES: Node[] = [
  { id: 'c1', type: 'customNode', position: { x: 50, y: 180 }, data: { label: 'Web / Mobile Client', type: 'client', config: {} } },
  { id: 'cdn1', type: 'customNode', position: { x: 280, y: 80 }, data: { label: 'Cloudflare CDN', type: 'cdn', config: { hit_ratio: 0.75 } } },
  { id: 'lb1', type: 'customNode', position: { x: 280, y: 280 }, data: { label: 'API Load Balancer', type: 'load_balancer', config: { algorithm: 'round_robin' } } },
  { id: 'app1', type: 'customNode', position: { x: 540, y: 180 }, data: { label: 'App Server Cluster', type: 'app_server', config: { instances: 3, cpu_cores: 4, autoscaling: true } } },
  { id: 'redis1', type: 'customNode', position: { x: 800, y: 80 }, data: { label: 'Redis Cache', type: 'redis', config: { hit_ratio: 0.85 } } },
  { id: 'db1', type: 'customNode', position: { x: 800, y: 280 }, data: { label: 'PostgreSQL Primary', type: 'sql_db', config: { read_capacity_rps: 5000, replicas: 2 } } },
];

const INITIAL_EDGES: Edge[] = [
  { id: 'e-c1-cdn', source: 'c1', target: 'cdn1', animated: true },
  { id: 'e-c1-lb', source: 'c1', target: 'lb1', animated: true },
  { id: 'e-cdn-lb', source: 'cdn1', target: 'lb1', animated: true },
  { id: 'e-lb-app', source: 'lb1', target: 'app1', animated: true },
  { id: 'e-app-redis', source: 'app1', target: 'redis1', animated: true },
  { id: 'e-app-db', source: 'app1', target: 'db1', animated: true },
];

const MAX_HISTORY = 30;

export const useStore = create<State>((set, get) => ({
  user: null,
  token: null,
  setUser: (user, token) => set({ user, token }),

  nodes: INITIAL_NODES,
  edges: INITIAL_EDGES,
  selectedNodeId: null,
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  // History for undo/redo
  history: [{ nodes: INITIAL_NODES, edges: INITIAL_EDGES }],
  historyIndex: 0,

  pushHistory: () => {
    const { nodes, edges, history, historyIndex } = get();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: [...nodes], edges: [...edges] });
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { historyIndex, history } = get();
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    set({ nodes: prev.nodes, edges: prev.edges, historyIndex: historyIndex - 1 });
  },

  redo: () => {
    const { historyIndex, history } = get();
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    set({ nodes: next.nodes, edges: next.edges, historyIndex: historyIndex + 1 });
  },

  onNodesChange: (changes) => set({ nodes: applyNodeChanges(changes, get().nodes) }),
  onEdgesChange: (changes) => set({ edges: applyEdgeChanges(changes, get().edges) }),
  onConnect: (connection) => {
    get().pushHistory();
    set({ edges: addEdge({ ...connection, animated: true }, get().edges) });
  },

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  addNode: (node) => {
    get().pushHistory();
    set({ nodes: [...get().nodes, node] });
  },

  updateNodeConfig: (nodeId, configUpdates, newLabel) => {
    const updatedNodes = get().nodes.map((n) => {
      if (n.id === nodeId) {
        return {
          ...n,
          data: {
            ...n.data,
            label: newLabel || (n.data as any).label,
            config: { ...(n.data as any).config, ...configUpdates },
          },
        };
      }
      return n;
    });
    set({
      nodes: updatedNodes,
      spofNodeIds: filterSpofNodeIds(get().spofNodeIds, updatedNodes),
      spofDetails: filterSpofDetails(get().spofDetails, updatedNodes),
    });
  },

  deleteNode: (nodeId) => {
    get().pushHistory();
    set({
      nodes: get().nodes.filter((n) => n.id !== nodeId),
      edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId,
    });
  },

  trafficConfig: DEFAULT_TRAFFIC,
  setTrafficConfig: (config) => set({ trafficConfig: config }),

  failures: [],
  addFailureScenario: (failure) => set({ failures: [...get().failures, failure] }),
  removeFailureScenario: (index) => set({ failures: get().failures.filter((_, i) => i !== index) }),
  clearFailures: () => set({ failures: [] }),

  activeTab: 'canvas',
  setActiveTab: (tab) => set({ activeTab: tab }),

  isSimulating: false,
  setIsSimulating: (sim) => set({ isSimulating: sim }),
  simulationProgress: 0,
  setSimulationProgress: (p) => set(state => ({ simulationProgress: typeof p === 'function' ? p(state.simulationProgress) : p })),
  currentTimeStep: 0,
  setCurrentTimeStep: (t) => set({ currentTimeStep: t }),

  simulationResults: null,
  setSimulationResults: (res) => {
    if (!res) { set({ simulationResults: null }); return; }
    // Filter spof_node_ids and spof_details using the same tier-redundancy logic
    // so the ObservabilityDashboard reads consistent data (no duplicate SPOF logic needed in UI).
    const nodes = get().nodes;
    const filteredSpofNodeIds = filterSpofNodeIds(res.spof_node_ids, nodes);
    const filteredSpofDetails = filterSpofDetails(
      (res.spof_details || []) as any[],
      nodes
    );

    let updatedScore = res.score;
    if (res.score && res.score.reliability) {
      const origSpofCount = res.spof_node_ids ? res.spof_node_ids.length : 0;
      const newSpofCount = filteredSpofNodeIds.length;
      if (origSpofCount !== newSpofCount) {
        const countDiff = origSpofCount - newSpofCount;
        const scoreDiff = countDiff * 4.0;

        const oldRelScore = res.score.reliability.score;
        const newRelScore = Math.min(20.0, Math.max(0.0, oldRelScore + scoreDiff));

        let updatedDetails = res.score.reliability.details.map((d: string) => {
          if (d.includes('Single Point(s) of Failure')) {
            return `-${newSpofCount * 4}: Detected ${newSpofCount} Single Point(s) of Failure.`;
          }
          return d;
        });

        const newTotalScore = Math.round((res.score.total_score + scoreDiff) * 10) / 10;

        updatedScore = {
          ...res.score,
          total_score: newTotalScore,
          reliability: {
            ...res.score.reliability,
            score: Math.round(newRelScore * 10) / 10,
            details: updatedDetails,
          },
        };
      }
    }

    set({
      simulationResults: {
        ...res,
        spof_node_ids: filteredSpofNodeIds,
        spof_details: filteredSpofDetails,
        score: updatedScore,
      },
    });
  },

  aiReview: null,
  setAiReview: (rev) => set({ aiReview: rev }),

  activeChallenge: null,
  setActiveChallenge: (challenge) => set({ activeChallenge: challenge }),

  snapshots: [],
  saveSnapshot: (name) => {
    const newSnapshot = {
      id: `snap-${Date.now()}`,
      name: name || `Snapshot #${get().snapshots.length + 1}`,
      timestamp: new Date().toLocaleTimeString(),
      architecture: { nodes: get().nodes, edges: get().edges },
      simulationResults: get().simulationResults,
      score: get().simulationResults?.score.total_score,
    };
    set({ snapshots: [...get().snapshots, newSnapshot] });
  },
  deleteSnapshot: (id) => set({ snapshots: get().snapshots.filter((s) => s.id !== id) }),

  validationWarnings: [],
  spofNodeIds: [],
  spofDetails: [],
  setValidationInfo: (warnings, spofs, details) => {
    const nodes = get().nodes;
    set({
      validationWarnings: warnings,
      spofNodeIds: filterSpofNodeIds(spofs, nodes),
      spofDetails: filterSpofDetails(details || [], nodes),
    });
  },

  resetCanvas: () => {
    set({ nodes: [], edges: [], selectedNodeId: null, simulationResults: null, failures: [], validationWarnings: [], spofNodeIds: [], spofDetails: [] });
    get().pushHistory();
  },
  loadSampleArchitecture: () => {
    get().pushHistory();
    set({ nodes: INITIAL_NODES, edges: INITIAL_EDGES, simulationResults: null, failures: [], validationWarnings: [], spofNodeIds: [], spofDetails: [] });
  },
  importArchitecture: (nodes, edges) => {
    get().pushHistory();
    set({ nodes, edges, simulationResults: null, validationWarnings: [], spofNodeIds: [], spofDetails: [] });
  },
}));
