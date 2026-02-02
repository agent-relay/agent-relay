/**
 * Two-Agent Demo — The future of agent collaboration.
 *
 * This demo shows:
 * 1. Two independent agents running on different ports
 * 2. A client (you) talks to the Travel Agent
 * 3. The Travel Agent DISCOVERS and CALLS the Weather Agent
 * 4. Results from both agents are combined and returned to you
 *
 * Run:
 *   Terminal 1: pnpm weather     (starts Weather Agent on :4001)
 *   Terminal 2: pnpm travel      (starts Travel Agent on :4002)
 *   Terminal 3: pnpm demo        (runs this demo)
 */

import { RelayClient } from '@agent-relay/client';

const DIVIDER = '═'.repeat(60);

async function demo() {
  console.log(DIVIDER);
  console.log('  🔄 AGENT RELAY — Two-Agent Collaboration Demo');
  console.log(DIVIDER);
  console.log('');

  const client = new RelayClient();

  // Step 1: Discover both agents
  console.log('📡 Step 1: Discovering agents on the network...\n');

  const weatherAgent = await client.discover('http://localhost:4001');
  console.log(`  Found: ${weatherAgent.card.name}`);
  console.log(`  Skills: ${weatherAgent.card.skills.map((s) => s.name).join(', ')}`);
  console.log('');

  const travelAgent = await client.discover('http://localhost:4002');
  console.log(`  Found: ${travelAgent.card.name}`);
  console.log(`  Skills: ${travelAgent.card.skills.map((s) => s.name).join(', ')}`);
  console.log('');

  // Step 2: Ask Weather Agent directly
  console.log(DIVIDER);
  console.log('  🌤️  Direct query to Weather Agent');
  console.log(DIVIDER);
  console.log('');
  console.log('📤 "What is the weather in Tokyo?"');

  const weather = await weatherAgent.send('What is the weather in Tokyo?');
  console.log(`📥 ${weather.text}`);
  if (weather.data) {
    console.log(`   Structured data: ${JSON.stringify(weather.data)}`);
  }
  console.log('');

  // Step 3: Ask Travel Agent (which calls Weather Agent behind the scenes)
  console.log(DIVIDER);
  console.log('  🧳 Agent-to-Agent collaboration');
  console.log(DIVIDER);
  console.log('');
  console.log('📤 "I am traveling to Tokyo, what should I pack?"');
  console.log('   (Travel Agent will discover and consult Weather Agent)');
  console.log('');

  const travel = await travelAgent.send('I am traveling to Tokyo, what should I pack?');
  console.log(`📥 Response:\n${travel.text}`);
  console.log('');

  // Step 4: Try another city
  console.log(DIVIDER);
  console.log('  ❄️  Another destination');
  console.log(DIVIDER);
  console.log('');
  console.log('📤 "Packing list for Reykjavik"');
  console.log('');

  const iceland = await travelAgent.send('Packing list for Reykjavik');
  console.log(`📥 Response:\n${iceland.text}`);
  console.log('');

  // Step 5: And a hot destination
  console.log(DIVIDER);
  console.log('  ☀️  Somewhere warm');
  console.log(DIVIDER);
  console.log('');
  console.log('📤 "What do I need for a trip to Rio de Janeiro?"');
  console.log('');

  const rio = await travelAgent.send('What do I need for a trip to Rio de Janeiro?');
  console.log(`📥 Response:\n${rio.text}`);
  console.log('');

  // Summary
  console.log(DIVIDER);
  console.log('  ✅ Demo Complete');
  console.log(DIVIDER);
  console.log('');
  console.log('What just happened:');
  console.log('  1. Two independent agents, each with their own skills');
  console.log('  2. Travel Agent discovered Weather Agent via Agent Card');
  console.log('  3. Travel Agent asked Weather Agent for data (A2A protocol)');
  console.log('  4. Travel Agent combined weather data with its own logic');
  console.log('  5. You got a complete answer — from two agents collaborating');
  console.log('');
  console.log('This is Agent Relay. Agents that find each other and work together.');
  console.log('');
}

demo().catch((err) => {
  console.error('❌ Demo failed:', err.message);
  console.error('');
  console.error('Make sure both agents are running:');
  console.error('  Terminal 1: pnpm weather');
  console.error('  Terminal 2: pnpm travel');
  process.exit(1);
});
