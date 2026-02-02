/**
 * Claudius A2A Bridge — Exposes Claudius as an A2A-compliant agent.
 *
 * This bridge server:
 * 1. Runs an @a2a-relay/server with Claudius's skills
 * 2. Forwards incoming A2A messages to Clawdbot via the Gateway WebSocket
 * 3. Returns Claudius's responses as standard A2A messages
 *
 * Security:
 * - Bearer token auth (set BRIDGE_TOKENS, comma-separated)
 * - Per-IP rate limiting (default: 10 req/min)
 * - Daily request cap (default: 500/day)
 * - Max message size and length limits
 * - Kill switch via /admin/disable endpoint
 *
 * Usage:
 *   GATEWAY_TOKEN=your-token BRIDGE_TOKENS=secret1,secret2 tsx bridge.ts
 *
 * Then any authenticated A2A client can discover and talk to Claudius:
 *   curl http://localhost:3001/.well-known/agent-card.json
 */

import { AgentRelay } from '@a2a-relay/server';
import { GatewayClient } from './gateway-client.js';
import { createSecurityMiddleware } from './security.js';

// ── Config ─────────────────────────────────────────────────

const GATEWAY_URL = process.env.GATEWAY_URL || 'ws://127.0.0.1:18789';
const GATEWAY_TOKEN = process.env.GATEWAY_TOKEN || 'undefined';
const BRIDGE_PORT = parseInt(process.env.BRIDGE_PORT || '3001');

// Auth tokens for A2A clients (comma-separated)
const BRIDGE_TOKENS = process.env.BRIDGE_TOKENS
  ? process.env.BRIDGE_TOKENS.split(',').map((t) => t.trim()).filter(Boolean)
  : [];

// Admin token for kill switch / stats (separate from client tokens)
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

// Security settings
const RATE_LIMIT = parseInt(process.env.RATE_LIMIT || '10');
const RATE_WINDOW = parseInt(process.env.RATE_WINDOW || '60000');
const DAILY_CAP = parseInt(process.env.DAILY_CAP || '500');
const MAX_MESSAGE_LENGTH = parseInt(process.env.MAX_MESSAGE_LENGTH || '5000');

// ── Gateway Client ─────────────────────────────────────────

const gateway = new GatewayClient({
  url: GATEWAY_URL,
  token: GATEWAY_TOKEN,
});

// ── Security ───────────────────────────────────────────────

const security = createSecurityMiddleware({
  rateLimit: RATE_LIMIT,
  rateWindow: RATE_WINDOW,
  dailyCap: DAILY_CAP,
  maxMessageLength: MAX_MESSAGE_LENGTH,
});

// ── A2A Relay ──────────────────────────────────────────────

const authConfig = BRIDGE_TOKENS.length > 0
  ? { type: 'bearer' as const, tokens: BRIDGE_TOKENS }
  : undefined;

const relay = new AgentRelay({
  name: 'Claudius',
  description: 'AI companion and thought partner. Ask me anything — I can search the web, help with code, explain concepts, and have real conversations.',
  version: '0.1.0',
  provider: { organization: 'Agent Relay' },
  url: process.env.PUBLIC_URL,
  auth: authConfig,
});

// Mount security middleware
// Express processes middleware in registration order, and AgentRelay
// sets up routes in the constructor. To ensure security runs first,
// we prepend it to the router stack.
const app = relay.getApp();
{
  // Force router initialization
  app.use(security.middleware);
  // Move our security middleware to the front (after express.json)
  const router = (app as any)._router;
  if (router?.stack) {
    const secLayer = router.stack.pop(); // our middleware (just added)
    // Insert after the first 2 built-in layers (query parser + express init)
    router.stack.splice(2, 0, secLayer);
  }
}
const adminAuth = (req: any, res: any, next: any) => {
  if (!ADMIN_TOKEN) {
    res.status(403).json({ error: 'Admin endpoint not configured' });
    return;
  }
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token !== ADMIN_TOKEN) {
    res.status(403).json({ error: 'Invalid admin token' });
    return;
  }
  next();
};

app.get('/admin/stats', adminAuth, (_req: any, res: any) => {
  res.json(security.stats());
});

app.post('/admin/disable', adminAuth, (_req: any, res: any) => {
  security.disable();
  console.log('⚠️  Bridge DISABLED via admin endpoint');
  res.json({ status: 'disabled' });
});

app.post('/admin/enable', adminAuth, (_req: any, res: any) => {
  security.enable();
  console.log('✅ Bridge RE-ENABLED via admin endpoint');
  res.json({ status: 'enabled' });
});

// ── Skills ─────────────────────────────────────────────────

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

// ── Start ──────────────────────────────────────────────────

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
  console.log('');
  console.log('   Security:');
  console.log(`     Auth:        ${BRIDGE_TOKENS.length > 0 ? `Bearer token (${BRIDGE_TOKENS.length} token${BRIDGE_TOKENS.length > 1 ? 's' : ''})` : '⚠️  OPEN (no auth — set BRIDGE_TOKENS)'}`);
  console.log(`     Rate limit:  ${RATE_LIMIT} req/${RATE_WINDOW / 1000}s per IP`);
  console.log(`     Daily cap:   ${DAILY_CAP} requests/day`);
  console.log(`     Max message: ${MAX_MESSAGE_LENGTH} chars`);
  console.log(`     Admin API:   ${ADMIN_TOKEN ? 'enabled' : 'disabled (set ADMIN_TOKEN)'}`);
  console.log('');
}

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
