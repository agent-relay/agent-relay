/**
 * @agent-relay/server
 *
 * Build A2A-compliant agents in minutes.
 *
 * @example
 * ```typescript
 * import { AgentRelay } from '@agent-relay/server';
 *
 * const relay = new AgentRelay({
 *   name: 'My Agent',
 *   description: 'What my agent does',
 *   version: '0.1.0',
 * });
 *
 * relay.skill({
 *   id: 'greet',
 *   name: 'Greeting',
 *   description: 'Say hello',
 *   handler: async (ctx) => `Hello! You said: ${ctx.text}`,
 * });
 *
 * relay.listen(3000);
 * ```
 */

export { AgentRelay } from './relay.js';
export type {
  AgentRelayConfig,
  SkillDefinition,
  SkillContext,
  SkillResult,
  SkillHandler,
  MessagePart,
  AuthConfig,
  RelayEvents,
} from './types.js';
