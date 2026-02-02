/**
 * Agent Relay Client — Types
 */

/** An Agent Card as returned by discovery */
export interface AgentCard {
  name: string;
  description: string;
  protocolVersion: string;
  version: string;
  url: string;
  provider?: {
    organization: string;
    url?: string;
  };
  capabilities?: {
    streaming?: boolean;
    pushNotifications?: boolean;
  };
  authentication?: {
    schemes: string[];
  };
  defaultInputModes?: string[];
  defaultOutputModes?: string[];
  skills: AgentSkill[];
}

/** A skill described in an Agent Card */
export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  tags?: string[];
  examples?: string[];
  inputModes?: string[];
  outputModes?: string[];
}

/** Options for sending a message */
export interface SendOptions {
  /** Target a specific skill by ID */
  skill?: string;
  /** Context ID for grouping related interactions */
  contextId?: string;
  /** Auth token (overrides client default) */
  token?: string;
}

/** A response from an agent */
export interface AgentResponse {
  /** The full text response (combined from text parts) */
  text: string;
  /** Structured data (if returned) */
  data?: Record<string, unknown>;
  /** Raw message parts */
  parts: MessagePart[];
  /** Message ID */
  messageId: string;
  /** Context ID */
  contextId?: string;
}

/** Message part types */
export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'data'; data: Record<string, unknown> }
  | { kind: 'file'; file: { name: string; mimeType: string; uri?: string; bytes?: string } };
