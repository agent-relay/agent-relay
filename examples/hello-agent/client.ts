/**
 * Hello Client — Discovers and talks to the Hello Agent.
 *
 * Make sure the agent is running first: pnpm start
 * Then: pnpm test-client
 */

import { RelayClient } from '@agent-relay/client';

async function main() {
  const client = new RelayClient();

  // 1. Discover the agent
  console.log('🔍 Discovering agent at http://localhost:3000...\n');
  const agent = await client.discover('http://localhost:3000');

  console.log(`Found: ${agent.card.name}`);
  console.log(`Description: ${agent.card.description}`);
  console.log(`Skills: ${agent.card.skills.map((s) => s.id).join(', ')}`);
  console.log('');

  // 2. Send a greeting
  console.log('📤 Sending: "Hey there, what can you do?"');
  const greeting = await agent.send('Hey there, what can you do?');
  console.log(`📥 Response: ${greeting.text}\n`);

  // 3. Ask for the time
  console.log('📤 Sending: "What time is it?"');
  const time = await agent.send('What time is it?');
  console.log(`📥 Response: ${time.text}`);
  if (time.data) {
    console.log(`   Data: ${JSON.stringify(time.data)}`);
  }
  console.log('');

  // 4. Check skills
  console.log(`Has 'greet' skill: ${agent.hasSkill('greet')}`);
  console.log(`Has 'weather' skill: ${agent.hasSkill('weather')}`);

  console.log('\n✅ Done! Agent Relay is working.');
}

main().catch(console.error);
