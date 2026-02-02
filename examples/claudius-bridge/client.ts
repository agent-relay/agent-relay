/**
 * Test client for the Claudius A2A Bridge.
 *
 * Start the bridge first: pnpm start
 * Then run: pnpm test-client
 */

import { RelayClient } from '@a2a-relay/client';

const DIVIDER = '─'.repeat(60);
const BRIDGE_URL = process.env.BRIDGE_URL || 'http://localhost:3001';

async function main() {
  const client = new RelayClient();

  console.log(`🔍 Discovering Claudius at ${BRIDGE_URL}...\n`);
  const claudius = await client.discover(BRIDGE_URL);

  console.log(`Found: ${claudius.card.name}`);
  console.log(`Description: ${claudius.card.description}`);
  console.log(`Skills:`);
  for (const skill of claudius.card.skills) {
    console.log(`  - ${skill.name} (${skill.id}): ${skill.description}`);
  }
  console.log('');

  // Test 1: General question
  console.log(DIVIDER);
  console.log('📤 "What is the A2A protocol and why should developers care?"');
  console.log(DIVIDER);
  const q1 = await claudius.send('What is the A2A protocol and why should developers care?');
  console.log(`📥 ${q1.text}\n`);

  // Test 2: Code help
  console.log(DIVIDER);
  console.log('📤 "Write a TypeScript function that debounces another function"');
  console.log(DIVIDER);
  const q2 = await claudius.send('Write a TypeScript function that debounces another function');
  console.log(`📥 ${q2.text}\n`);

  console.log(DIVIDER);
  console.log('✅ Claudius responded via A2A protocol!');
  console.log('   Any A2A-compliant agent can now discover and talk to Claudius.');
  console.log(DIVIDER);
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  console.error(`\nMake sure the bridge is running: pnpm start`);
  process.exit(1);
});
