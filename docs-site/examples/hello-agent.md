# Hello Agent

The simplest possible Agent Relay agent — greets you and tells the time.

## The Agent

```typescript
import { AgentRelay } from '@a2a-relay/server';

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
    return `👋 Hello! I'm the Hello Agent. You said: "${ctx.text}". I'm running on Agent Relay!`;
  },
});

// Skill 2: Time
relay.skill({
  id: 'time',
  name: 'Current Time',
  description: 'Tell the current date and time',
  tags: ['time', 'date', 'clock'],
  examples: ['What time is it?', 'Current date?'],
  handler: async () => ({
    text: `🕐 The current time is ${new Date().toLocaleTimeString()} on ${new Date().toLocaleDateString()}.`,
    data: {
      iso: new Date().toISOString(),
      timestamp: Date.now(),
    },
  }),
});

relay.listen(3000);
```

## The Client

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();
const agent = await client.discover('http://localhost:3000');

console.log(`Found: ${agent.card.name}`);
console.log(`Skills: ${agent.card.skills.map(s => s.id).join(', ')}`);

// Send a greeting
const greeting = await agent.send('Hey there!');
console.log(greeting.text);

// Ask for the time
const time = await agent.send('What time is it?');
console.log(time.text);
console.log(time.data); // { iso: "2025-...", timestamp: 1234567890 }
```

## Run It

```bash
# Terminal 1 — start the agent
npx tsx agent.ts

# Terminal 2 — run the client
npx tsx client.ts
```

## What to Notice

- **Two skills** registered on one agent — messages route automatically based on keywords
- **Structured data** — the time skill returns both text and machine-readable data
- **Agent Card** — generated from your skill definitions, available at `/.well-known/agent-card.json`
- **Zero config** — no YAML, no JSON config files. Just TypeScript.
