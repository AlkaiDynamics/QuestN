/**
 * Core Domain Models for the QuestN Project.
 *
 * This file defines the TypeScript interfaces for all primary entities,
 * ensuring type safety and consistency across the application.
 */
export type NodeLevel = "high" | "mid" | "low" | "granular" | "explored";
export type NodeStatus = "draft" | "active" | "archived" | "completed";
export type NodeKind = "text" | "task" | "decision" | "cliff" | "template" | "research" | "code" | "schedule";
export type TaskEffort = "XS" | "S" | "M" | "L" | "XL";
export type TaskPriority = "L" | "M" | "H";
export type TaskStatus = "todo" | "doing" | "blocked" | "done";
export type DecisionChoice = "a" | "b" | "c" | "d" | "e";
export type EdgeKind = "requisite-dependent" | "requisite-variable" | "requisite-interchangeable" | "non-dependent";
export type AgentName = "author" | "adversary" | "scheduler" | "time-llama" | "socratic" | "voice";
export type MemoryType = "embedding" | "highlight" | "cliff" | "lesson" | "checklist";
/**
 * Represents an embedded media object within a NodeCard.
 */
export interface Embed {
    type: "audio" | "video" | "image" | "file";
    url: string;
    description?: string;
    vectorRef?: string;
}
/**
 * The base entity for all content, a NodeCard. Everything in QuestN is a node.
 */
export interface NodeCard {
    id: string;
    level: NodeLevel;
    weight: number;
    content: string;
    embeds: Embed[];
    meta: {
        title: string;
        summary?: string;
        tokens?: number;
        createdAt: Date;
        updatedAt: Date;
        owner: string;
        tags: string[];
    };
    backside: {
        prompts: string[];
        negativePrompts: string[];
        variables: Record<string, any>;
    };
    children: string[];
    parent?: string;
    status: NodeStatus;
    kinds: NodeKind[];
}
/**
 * Extends NodeCard for specific task-related attributes.
 */
export interface TaskNode extends NodeCard {
    task: {
        start?: Date;
        due?: Date;
        effort?: TaskEffort;
        assignees: string[];
        priority: TaskPriority;
        status: TaskStatus;
        deps: string[];
    };
}
/**
 * Extends NodeCard for decision-making and routing.
 */
export interface DecisionNode extends NodeCard {
    choices: {
        a: string;
        b: string;
        c: string;
        d: string;
        e: string;
    };
    selection?: DecisionChoice;
    customText?: string;
    routes: {
        a?: string;
        b?: string;
        c?: string;
        d?: string;
        e?: string;
    };
}
/**
 * Represents the active reasoning context.
 */
export interface ContextString {
    id: string;
    root: string;
    chain: string[];
    weights: Record<string, number>;
    flags: {
        budgetStrict?: boolean;
        adhdMode?: boolean;
        nsfw?: boolean;
    };
}
/**
 * Represents a logical connection between two NodeCards.
 */
export interface Edge {
    id: string;
    from: string;
    to: string;
    kind: EdgeKind;
    strength: number;
    label?: string;
}
/**
 * Represents an AI agent with its capabilities and policy.
 */
export interface AgentProfile {
    name: AgentName;
    capabilities: string[];
    policy: {
        temperature: number;
        cutoffRules?: string[];
        stopwords?: string[];
        retryBackoff?: number;
        HITLRequired?: boolean;
    };
}
/**
 * Represents a distilled piece of knowledge or a memory artifact.
 */
export interface MemoryArtifact {
    id: string;
    type: MemoryType;
    links: string[];
    vectorRef?: string;
    text?: string;
    score?: number;
}
export interface NodeRow {
    id: string;
    level: string;
    weight: number;
    content: string;
    embeds: string;
    meta: string;
    backside: string;
    children: string;
    parent?: string;
    status: string;
    kinds: string;
    task_start?: string;
    task_due?: string;
    task_effort?: string;
    task_assignees?: string;
    task_priority?: string;
    task_status?: string;
    task_deps?: string;
    choices?: string;
    selection?: string;
    customText?: string;
    routes?: string;
}
export interface EdgeRow {
    id: string;
    from: string;
    to: string;
    kind: string;
    strength: number;
    label?: string;
}
export interface ContextRow {
    id: string;
    root: string;
    chain: string;
    weights: string;
    flags: string;
}
//# sourceMappingURL=questn.d.ts.map