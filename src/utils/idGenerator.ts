import { randomUUID } from 'crypto';

/**
 * Generates a unique node ID using UUID format
 * @param type The node type (e.g., 'text', 'task', 'decision')
 * @returns A unique ID in the format: ECS::questn::<type>::<uuid>
 */
export const generateNodeId = (type: string): string => {
  return `ECS::questn::${type}::${randomUUID()}`;
};

/**
 * Generates a unique edge ID using UUID format
 * @returns A unique ID in the format: EDGE::<uuid>
 */
export const generateEdgeId = (): string => {
  return `EDGE::${randomUUID()}`;
};