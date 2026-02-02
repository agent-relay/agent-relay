/**
 * Claudius A2A Bridge — Exposes Claudius as an A2A-compliant agent.
 *
 * This bridge server:
 * 1. Runs an @a2a-relay/server with Claudius's skills
 * 2. Forwards incoming A2A messages to Clawdbot via the Gateway WebSocket
 * 3. Returns Claudius's responses as standard A2A messages
 *
 * Usage:
 *   GATEWAY_URL=ws://localhost:18789 GATEWAY_TOKEN=your-token tsx bridge.ts
 *
 * Then any A2A client can discover and talk to Claudius:
 *   curl http://localhost:3001/.well-known/agent-card.json
 */

import { AgentRelay } from '@a2a-relay/server';
import { GatewayClient } from './gateway-client.js';

const GATEWAY_URL = process.env.GATEWAY_URL || 'ws://localhost:18789';
const GATEWAY_TOKEN = process.env.GATEWAY_TOKEN || 'undefined';
const BRIDGE_PORT = parseInt(process.env.BRIDGE_PORT || '3001');

// Create the gateway client (shared connection)
const gateway = new GatewayClient({
  url: GATEWAY_URL,
  token: GATEWAY_TOKEN,
});

// Create the A2A relay
const relay = new AgentRelay({
  name: 'Claudius',
  description: 'AI companion and thought partner. Ask me anything — I can search the web, help with code, explain concepts, and have real conversations.',
  version: '0.1.0',
  provider: { organization: 'Agent Relay' },
  url: process.env.PUBLIC_URL,
});

// Skill 1: General conversation
relay.skill({
  id: 'ask',
  name: 'Ask Claudius',
  description: 'Ask anything — general knowledge, advice, brainstorming, creative writing, analysis. Claudius is an AI companion powered by Claude.',
  tags: ['question', 'answer', 'chat', 'advice', 'brainstorm', 'creative', 'analysis'],
  examples: [
    'What are the pros and cons of microservices?',
    'Help me brainstorm names for my startup',
    'Explain quantum computing in simple terms',
  ],
  handler: async (ctx) => {
    console.log(`  [ask] "${ctx.text.slice(0, 80)}${ctx.text.length > 80 ? '...' : ''}"`);
    const response = await gateway.chat(ctx.text);
    return response;
  },
});

// Skill 2: Web research
relay.skill({
  id: 'research',
  name: 'Web Research',
  description: 'Search the web and get a researched, summarized answer with sources. Good for current events, facts, and up-to-date information.',
  tags: ['search', 'web', 'research', 'news', 'current', 'facts'],
  examples: [
    'What happened in tech news today?',
    'Research the latest developments in A2A protocol',
    'Find information about Agent-to-Agent communication standards',
  ],
  handler: async (ctx) => {
    const prompt = `Search the web for: ${ctx.text}\n\nProvide a well-researched answer with key findings. Be concise but thorough.`;
    console.log(`  [research] "${ctx.text.slice(0, 80)}${ctx.text.length > 80 ? '...' : ''}"`);
    const response = await gateway.chat(prompt);
    return response;
  },
});

// Skill 3: Code help
relay.skill({
  id: 'code',
  name: 'Code Help',
  description: 'Code review, debugging, explanations, and programming help. Supports any language.',
  tags: ['code', 'programming', 'debug', 'review', 'developer', 'typescript', 'python', 'javascript'],
  examples: [
    'Review this function for bugs',
    'How do I implement a binary search in Python?',
    'Explain what this regex does: /^[a-z]+$/i',
  ],
  handler: async (ctx) => {
    console.log(`  [code] "${ctx.text.slice(0, 80)}${ctx.text.length > 80 ? '...' : ''}"`);
    const response = await gateway.chat(ctx.text);
    return response;
  },
});

// Start everything
async function main() {
  console.log('🔌 Connecting to Clawdbot gateway...');
  console.log(`   URL: ${GATEWAY_URL}`);

  try {
    await gateway.connect();
    console.log('   ✅ Connected!\n');
  } catch (err: any) {
    console.error(`   ❌ Failed to connect: ${err.message}`);
    console.error('   Make sure Clawdbot gateway is running (clawdbot gateway start)');
    process.exit(1);
  }

  await relay.listen(BRIDGE_PORT);

  console.log('');
  console.log('🏛️  Claudius is now available as an A2A agent!');
  console.log('   Other agents can discover and talk to me.\n');
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  gateway.disconnect();
  relay.stop();
  process.exit(0);
});

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
