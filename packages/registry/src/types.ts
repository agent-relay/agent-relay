/**
 * Registry types.
 */

/** An agent skill (from the Agent Card) */
export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  tags?: string[];
  examples?: string[];
}

/** An Agent Card as stored in the registry */
export interface RegisteredAgent {
  /** Registry-assigned unique ID */
  id: string;

  /** Agent name */
  name: string;

  /** What this agent does */
  description: string;

  /** The agent's A2A endpoint URL */
  url: string;

  /** Agent version */
  version?: string;

  /** Who runs this agent */
  provider?: {
    organization: string;
    url?: string;
  };

  /** Skills this agent offers */
  skills: AgentSkill[];

  /** All tags across all skills (flattened, for search) */
  tags: string[];

  /** Auth required? */
  authRequired: boolean;

  /** When this agent was registered */
  registeredAt: string;

  /** Last time the agent was verified reachable */
  lastSeenAt: string;

  /** Is the agent currently reachable? */
  status: 'online' | 'offline' | 'unknown';

  /** API key that registered this agent (hidden from public view) */
  ownerKey?: string;

  /** Owner name (from API key) */
  ownerName?: string;

  /** Owner organization (from API key) */
  ownerOrganization?: string;
}

/** Request body for registering an agent */
export interface RegisterRequest {
  /** The agent's base URL (we'll fetch the Agent Card from /.well-known/agent-card.json) */
  url: string;

  /** Optional: provide the Agent Card directly instead of fetching it */
  agentCard?: {
    name: string;
    description?: string;
    url: string;
    version?: string;
    provider?: { organization: string; url?: string };
    authentication?: { schemes: string[] };
    skills: AgentSkill[];
  };
}

/** Search query parameters */
export interface SearchQuery {
  /** Free-text search (matches name, description, skill names/descriptions) */
  q?: string;

  /** Filter by tags */
  tags?: string[];

  /** Filter by skill ID */
  skill?: string;

  /** Max results */
  limit?: number;

  /** Offset for pagination */
  offset?: number;
}

/** Registry configuration */
export interface RegistryConfig {
  /** Port to listen on (default: 3002) */
  port?: number;

  /** File path for persistent storage (default: in-memory only) */
  dataFile?: string;

  /** Enable health checks — periodically verify registered agents are reachable */
  healthCheck?: boolean;

  /** Health check interval in ms (default: 300_000 = 5 min) */
  healthCheckInterval?: number;

  /** Admin token for protected endpoints (delete, etc.) */
  adminToken?: string;

  /** Require API keys for registration (default: false for backward compat) */
  requireApiKey?: boolean;
}
