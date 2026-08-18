import {
  SimulationResponse, AIReviewResponse, Challenge, Project, User
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:8000/api';

export function getAuthHeader(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function runSimulationApi(
  architecture: { nodes: any[]; edges: any[] },
  traffic: any,
  failures: any[]
): Promise<SimulationResponse> {
  const res = await fetch(`${API_BASE}/simulations/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify({ architecture, traffic, failures })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: 'Simulation failed' }));
    throw new Error(errorData.detail || 'Simulation error');
  }
  return res.json();
}

export async function validateGraphApi(architecture: { nodes: any[]; edges: any[] }) {
  const res = await fetch(`${API_BASE}/simulations/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(architecture),
  });
  if (!res.ok) throw new Error('Graph validation failed');
  return res.json();
}

export async function getAIReviewApi(
  architecture: { nodes: any[]; edges: any[] },
  simulationResults: SimulationResponse
): Promise<AIReviewResponse> {
  const res = await fetch(`${API_BASE}/ai/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify({ architecture, simulation_results: simulationResults }),
  });
  if (!res.ok) throw new Error('AI Review generation failed');
  return res.json();
}

export async function getChallengesApi(): Promise<Challenge[]> {
  const res = await fetch(`${API_BASE}/challenges`);
  if (!res.ok) throw new Error('Failed to fetch challenges');
  return res.json();
}

export async function registerApi(email: string, password: string, full_name?: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, full_name }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Registration failed');
  }
  return res.json();
}

export async function loginApi(email: string, password: string): Promise<{ access_token: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Login failed');
  }
  return res.json();
}

export async function getMeApi(): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: getAuthHeader(),
  });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
}

export async function getProjectsApi(): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects`, {
    headers: getAuthHeader(),
  });
  if (!res.ok) return [];
  return res.json();
}

export async function saveProjectApi(title: string, description: string, architecture: any): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify({ title, description, architecture_json: architecture }),
  });
  if (!res.ok) throw new Error('Failed to save project');
  return res.json();
}
