import { Node } from '@xyflow/react';
import { SPOFDetail } from '@/types';

/**
 * Checks if a canvas node has internal tier redundancy.
 * A node with instances > 1, autoscaling enabled, or replicas > 1 is redundant
 * and MUST NOT be flagged as a Single Point of Failure.
 */
export function hasTierRedundancy(node: Node | undefined | null): boolean {
  if (!node) return false;
  const cfg = (node.data as any)?.config || {};
  const instances = Number(cfg.instances) || 1;
  const autoscaling = Boolean(cfg.autoscaling);
  const replicas = Number(cfg.replicas) || 1;
  return instances > 1 || autoscaling || replicas > 1;
}

/**
 * Returns true if the node ID is an active SPOF (present in spofNodeIds AND lacks tier redundancy).
 */
export function isNodeSpof(id: string, nodes: Node[], spofNodeIds: string[]): boolean {
  if (!spofNodeIds.includes(id)) return false;
  const node = nodes.find((n) => n.id === id);
  return !hasTierRedundancy(node);
}

/**
 * Filters a list of SPOF node IDs to only those that lack tier redundancy.
 */
export function filterSpofNodeIds(spofNodeIds: string[], nodes: Node[]): string[] {
  return spofNodeIds.filter((id) => {
    const node = nodes.find((n) => n.id === id);
    return !hasTierRedundancy(node);
  });
}

/**
 * Filters a list of SPOF details to only those that lack tier redundancy.
 */
export function filterSpofDetails(spofDetails: SPOFDetail[], nodes: Node[]): SPOFDetail[] {
  return spofDetails.filter((sd) => {
    const node = nodes.find((n) => n.id === sd.node_id);
    return !hasTierRedundancy(node);
  });
}
