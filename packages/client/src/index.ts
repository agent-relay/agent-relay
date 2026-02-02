/**
 * @agent-relay/client
 *
 * Discover and communicate with A2A agents.
 *
 * @example
 * ```typescript
 * import { RelayClient } from '@agent-relay/client';
 *
 * const client = new RelayClient();
 * const agent = await client.discover('https://some-agent.com');
 * const response = await agent.send('Hello!');
 * console.log(response.text);
 * ```
 */

export { RelayClient, RemoteAgent } from './client.js';
export type {
  AgentCard,
  AgentSkill,
  AgentResponse,
  SendOptions,
  MessagePart,
} from './types.js';
