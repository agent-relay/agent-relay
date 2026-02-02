/**
 * @a2a-relay/registry
 *
 * Open agent registry — discover and register A2A agents.
 *
 * @example
 * ```typescript
 * import { AgentRegistry } from '@a2a-relay/registry';
 *
 * const registry = new AgentRegistry({
 *   port: 3002,
 *   dataFile: './agents.json',
 * });
 *
 * registry.listen();
 * ```
 */

export { AgentRegistry } from './registry.js';
export { AgentStore } from './store.js';
export { ApiKeyStore } from './apikeys.js';
export type { ApiKey } from './apikeys.js';
export type {
  RegistryConfig,
  RegisteredAgent,
  RegisterRequest,
  SearchQuery,
  AgentSkill,
} from './types.js';
