/**
 * Utility functions for serializing/deserializing node data to/from DB rows.
 */

import { NodeCard, TaskNode, DecisionNode } from '../types/questn';

type AnyNode = NodeCard | TaskNode | DecisionNode;

export function toDbRow(node: AnyNode): Record<string, any> {
  return {
    ...node,
    embeds: JSON.stringify(node.embeds),
    meta: JSON.stringify(node.meta),
    backside: JSON.stringify(node.backside),
    children: JSON.stringify(node.children),
    kinds: JSON.stringify(node.kinds),
    // TaskNode fields
    task_start: 'task' in node && node.task?.start ? node.task.start.toISOString() : null,
    task_due: 'task' in node && node.task?.due ? node.task.due.toISOString() : null,
    task_effort: 'task' in node ? node.task?.effort ?? null : null,
    task_assignees: 'task' in node ? JSON.stringify(node.task?.assignees ?? []) : null,
    task_priority: 'task' in node ? node.task?.priority ?? null : null,
    task_status: 'task' in node ? node.task?.status ?? null : null,
    task_deps: 'task' in node ? JSON.stringify(node.task?.deps ?? []) : null,
    // DecisionNode fields
    choices: 'choices' in node ? JSON.stringify((node as DecisionNode).choices) : null,
    selection: 'choices' in node ? (node as DecisionNode).selection ?? null : null,
    customText: 'choices' in node ? (node as DecisionNode).customText ?? null : null,
    routes: 'choices' in node ? JSON.stringify((node as DecisionNode).routes ?? {}) : null,
  };
}

export function fromDbRow(row: Record<string, any>): AnyNode {
  const baseNode: NodeCard = {
    id: row.id,
    level: row.level,
    weight: row.weight,
    content: row.content,
    embeds: JSON.parse(row.embeds),
    meta: JSON.parse(row.meta),
    backside: JSON.parse(row.backside),
    children: JSON.parse(row.children),
    parent: row.parent || undefined,
    status: row.status,
    kinds: JSON.parse(row.kinds),
  };

  // TaskNode
  if (row.task_priority) {
    return {
      ...baseNode,
      task: {
        start: row.task_start ? new Date(row.task_start) : undefined,
        due: row.task_due ? new Date(row.task_due) : undefined,
        effort: row.task_effort ?? undefined,
        assignees: row.task_assignees ? JSON.parse(row.task_assignees) : [],
        priority: row.task_priority,
        status: row.task_status,
        deps: row.task_deps ? JSON.parse(row.task_deps) : [],
      },
    } as TaskNode;
  }

  // DecisionNode
  if (row.choices) {
    return {
      ...baseNode,
      choices: JSON.parse(row.choices),
      selection: row.selection ?? undefined,
      customText: row.customText ?? undefined,
      routes: row.routes ? JSON.parse(row.routes) : {},
    } as DecisionNode;
  }

  return baseNode;
}