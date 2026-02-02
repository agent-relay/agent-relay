/**
 * Test client for the LLM Q&A Agent.
 *
 * Start the agent first: pnpm start
 * Then run: pnpm test-client
 */

import { RelayClient } from '@a2a-relay/client';

const DIVIDER = '─'.repeat(60);

async function main() {
  const client = new RelayClient();

  console.log('🔍 Discovering Q&A Agent at http://localhost:3000...\n');
  const agent = await client.discover('http://localhost:3000');

  console.log(`Found: ${agent.card.name}`);
  console.log(`Description: ${agent.card.description}`);
  console.log(`Skills: ${agent.card.skills.map((s) => `${s.name} (${s.id})`).join(', ')}`);
  console.log('');

  // Test 1: General Q&A
  console.log(DIVIDER);
  console.log('📤 "What is the A2A protocol and why does it matter?"');
  console.log(DIVIDER);
  const q1 = await agent.send('What is the A2A protocol and why does it matter?');
  console.log(`📥 ${q1.text}\n`);

  // Test 2: ELI5
  console.log(DIVIDER);
  console.log('📤 "ELI5: How does encryption work?"');
  console.log(DIVIDER);
  const q2 = await agent.send('ELI5: How does encryption work?');
  console.log(`📥 ${q2.text}\n`);

  // Test 3: Compare
  console.log(DIVIDER);
  console.log('📤 "Compare TypeScript vs JavaScript — should I switch?"');
  console.log(DIVIDER);
  const q3 = await agent.send('Compare TypeScript vs JavaScript — should I switch?');
  console.log(`📥 ${q3.text}\n`);

  console.log('✅ All queries answered by a real LLM through Agent Relay!');
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  console.error('\nMake sure the agent is running: pnpm start');
  process.exit(1);
});
