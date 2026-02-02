/**
 * Agent Relay — Core Types
 *
 * These types define the developer-facing API.
 * They map to A2A protocol types under the hood.
 */

/** Configuration for creating an Agent Relay instance */
export interface AgentRelayConfig {
  /** Human-readable name of your agent */
  name: string;

  /** What your agent does */
  description: string;

  /** Semantic version of your agent */
  version: string;

  /** A2A protocol version (defaults to '0.3.0') */
  protocolVersion?: string;

  /** Organization or person running this agent */
  provider?: {
    organization: string;
    url?: string;
  };

  /** Public URL where this agent is hosted (for Agent Card) */
  url?: string;

  /** Port to listen on (defaults to 3000) */
  port?: number;

  /** Authentication configuration */
  auth?: AuthConfig;

  /** Enable streaming support (defaults to false) */
  streaming?: boolean;

  /**
   * Registry URL(s) to auto-register with on startup.
   * Can be a single URL or an array for multiple registries.
   *
   * @example
   * registry: 'https://registry.agent-relay.dev'
   * registry: ['https://registry1.com', 'https://registry2.com']
   */
  registry?: string | string[];

  /**
   * How often to re-register (heartbeat) in ms.
   * Keeps the registry's health status up-to-date.
   * Default: 300_000 (5 minutes). Set to 0 to disable.
   */
  registryHeartbeat?: number;
}

/** Authentication configuration */
export interface AuthConfig {
  /** Auth scheme type */
  type: 'bearer' | 'none';

  /** Valid tokens (for bearer auth) */
  tokens?: string[];

  /** Custom auth validator function */
  validator?: (token: string) => boolean | Promise<boolean>;
}

/** Definition of a skill your agent can perform */
export interface SkillDefinition {
  /** Unique identifier for this skill */
  id: string;

  /** Human-readable name */
  name: string;

  /** What this skill does — other agents read this to decide if you're useful */
  description: string;

  /** Searchable tags */
  tags?: string[];

  /** Example queries that demonstrate this skill */
  examples?: string[];

  /** Accepted input modes (defaults to ['text']) */
  inputModes?: string[];

  /** Output modes (defaults to ['text']) */
  outputModes?: string[];

  /** The handler function — your actual logic */
  handler: SkillHandler;
}

/** The context passed to a skill handler */
export interface SkillContext {
  /** The user's message text */
  text: string;

  /** Raw message parts (for advanced use — files, structured data) */
  parts: MessagePart[];

  /** Task ID (if this is a long-running task) */
  taskId?: string;

  /** Context ID for grouping related interactions */
  contextId?: string;

  /** Emit a progress update (for streaming / long-running tasks) */
  progress: (status: string) => void;
}

/** What a skill handler returns */
export interface SkillResult {
  /** Text response */
  text?: string;

  /** Structured data response */
  data?: Record<string, unknown>;

  /** File response */
  file?: {
    name: string;
    mimeType: string;
    uri?: string;
    bytes?: string; // base64
  };
}

/** A skill handler function */
export type SkillHandler = (
  context: SkillContext
) => Promise<string | SkillResult>;

/** Message part types (simplified from A2A) */
export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'data'; data: Record<string, unknown> }
  | { kind: 'file'; file: { name: string; mimeType: string; uri?: string; bytes?: string } };

/** Events emitted by the relay */
export interface RelayEvents {
  /** Emitted when the server starts listening */
  ready: (info: { port: number; url: string }) => void;

  /** Emitted when a request is received */
  request: (info: { skill: string; text: string }) => void;

  /** Emitted on errors */
  error: (error: Error) => void;
}
