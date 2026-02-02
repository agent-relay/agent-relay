/**
 * Hello Agent — The simplest possible Agent Relay agent.
 *
 * Run: pnpm start
 * Then in another terminal: pnpm test-client
 */

import { AgentRelay } from '@agent-relay/server';

const relay = new AgentRelay({
  name: 'Hello Agent',
  description: 'A friendly agent that greets you and tells the time.',
  version: '0.1.0',
});

// Skill 1: Greeting
relay.skill({
  id: 'greet',
  name: 'Greeting',
  description: 'Say hello and introduce yourself',
  tags: ['hello', 'greeting', 'introduction'],
  examples: ['Hi there!', 'Who are you?', 'Hello!'],
  handler: async (ctx) => {
    return `👋 Hello! I'm the Hello Agent. You said: "${ctx.text}". I'm running on Agent Relay — the open infrastructure for the agent economy!`;
  },
});

// Skill 2: Time
relay.skill({
  id: 'time',
  name: 'Current Time',
  description: 'Tell the current date and time',
  tags: ['time', 'date', 'clock'],
  examples: ['What time is it?', 'Current date?'],
  handler: async () => {
    const now = new Date();
    return {
      text: `🕐 The current time is ${now.toLocaleTimeString()} on ${now.toLocaleDateString()}.`,
      data: {
        iso: now.toISOString(),
        timestamp: now.getTime(),
      },
    };
  },
});

// Start the agent
relay.listen(3000);
