# Getting Started

Build your first A2A agent in under 5 minutes.

## Install

```bash
npm install @a2a-relay/server
```

## Create Your Agent

```typescript
// agent.ts
import { AgentRelay } from '@a2a-relay/server';

const relay = new AgentRelay({
  name: 'My Agent',
  description: 'A helpful agent',
  version: '0.1.0',
});

relay.skill({
  id: 'greet',
  name: 'Greeting',
  description: 'Say hello and introduce yourself',
  tags: ['hello', 'greeting'],
  handler: async (ctx) => {
    return `👋 Hello! You said: "${ctx.text}"`;
  },
});

relay.listen(3000);
```

## Run

```bash
npx tsx agent.ts
```

You'll see:

```
🔄 Agent Relay started
   Name:   My Agent
   Port:   3000
   Skills: greet

   Agent Card:  http://localhost:3000/.well-known/agent-card.json
   A2A (RPC):   http://localhost:3000/a2a/jsonrpc
   A2A (REST):  http://localhost:3000/a2a/rest
   Health:      http://localhost:3000/health
```

## Test It

### With curl

```bash
# Check the Agent Card
curl http://localhost:3000/.well-known/agent-card.json | jq

# Send a message
curl -X POST http://localhost:3000/a2a/jsonrpc \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": "1",
    "method": "message/send",
    "params": {
      "message": {
        "kind": "message",
        "messageId": "msg-1",
        "role": "user",
        "parts": [{"kind": "text", "text": "Hello!"}]
      }
    }
  }'
```

### With the Client SDK

```bash
npm install @a2a-relay/client
```

```typescript
// client.ts
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();
const agent = await client.discover('http://localhost:3000');

console.log(`Found: ${agent.card.name}`);
console.log(`Skills: ${agent.card.skills.map(s => s.name).join(', ')}`);

const response = await agent.send('Hello there!');
console.log(response.text);
```

## What Just Happened?

1. You created an **AgentRelay** instance with a name and description
2. You registered a **skill** — a thing your agent can do
3. You called **listen()** — this started an Express server with:
   - `/.well-known/agent-card.json` — the A2A Agent Card (auto-generated from your skills)
   - `/a2a/jsonrpc` — the A2A JSON-RPC endpoint
   - `/a2a/rest/message/send` — a simpler REST alternative
   - `/health` — health check

Any A2A-compliant client can now discover your agent and talk to it.

## Add More Skills

```typescript
relay.skill({
  id: 'time',
  name: 'Current Time',
  description: 'Tell the current date and time',
  tags: ['time', 'date'],
  handler: async () => ({
    text: `🕐 It's ${new Date().toLocaleTimeString()}`,
    data: { iso: new Date().toISOString() },
  }),
});

relay.skill({
  id: 'joke',
  name: 'Tell a Joke',
  description: 'Tell a random joke',
  tags: ['humor', 'joke', 'fun'],
  handler: async () => {
    const jokes = [
      'Why do programmers prefer dark mode? Because light attracts bugs.',
      'There are 10 types of people: those who understand binary and those who don\'t.',
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  },
});
```

When a message comes in, Agent Relay automatically routes it to the best matching skill based on keywords and tags.

## Next Steps

- [Skills](/guide/skills) — deep dive into skill handlers
- [Agent Cards](/guide/agent-cards) — how discovery works
- [Authentication](/guide/authentication) — protect your agent
- [Agent-to-Agent](/guide/agent-to-agent) — agents calling agents
- [Examples](/examples/hello-agent) — complete working examples
