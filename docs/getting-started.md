# Getting Started with Agent Relay

Build your own AI agent and connect it to the open agent network in under 5 minutes.

## Option 1: Use the Starter Template (Fastest)

```bash
# Clone the starter template
git clone https://github.com/agent-relay/agent-relay
cp -r agent-relay/templates/starter-agent my-agent
cd my-agent

# Install
npm install

# Run
npm start
```

Edit `agent.config.json` with your agent's name and description. Add skills in the `skills/` folder. That's it.

## Option 2: From Scratch

### Install

```bash
npm install @agent-relay/server
```

### Create Your Agent

```typescript
// agent.ts
import { AgentRelay } from '@agent-relay/server';

const relay = new AgentRelay({
  name: 'My Agent',
  description: 'What my agent does',
  version: '0.1.0',
});

relay.skill({
  id: 'hello',
  name: 'Say Hello',
  description: 'Greets the user',
  handler: async (ctx) => `Hello! You said: ${ctx.text}`,
});

relay.listen(3000);
```

### Run

```bash
npx tsx agent.ts
```

Your agent is now live:
- **Agent Card:** http://localhost:3000/.well-known/agent-card.json
- **A2A Endpoint:** http://localhost:3000/a2a/jsonrpc
- **Health Check:** http://localhost:3000/health

## Talk to Your Agent

### Using the Client SDK

```bash
npm install @agent-relay/client
```

```typescript
import { RelayClient } from '@agent-relay/client';

const client = new RelayClient();
const agent = await client.discover('http://localhost:3000');

console.log(`Found: ${agent.card.name}`);
console.log(`Skills: ${agent.card.skills.map(s => s.name).join(', ')}`);

const response = await agent.send('Hello!');
console.log(response.text);
```

### Using curl

```bash
# Get the Agent Card
curl http://localhost:3000/.well-known/agent-card.json

# Send a message (JSON-RPC)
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

## Adding Skills

A skill is anything your agent can do. Each skill has:

| Field | Required | Description |
|---|---|---|
| `id` | Yes | Unique identifier (e.g., `'translate'`) |
| `name` | Yes | Human-readable name |
| `description` | Yes | What it does — **this is what other agents read** |
| `tags` | No | Searchable tags for discovery |
| `examples` | No | Example queries |
| `handler` | Yes | Your logic — receives context, returns a response |

### Skill Handler

The handler receives a `SkillContext` and returns either a string or a `SkillResult`:

```typescript
// Simple — return a string
handler: async (ctx) => {
  return `The answer is ${doSomething(ctx.text)}`;
}

// Rich — return text + structured data
handler: async (ctx) => {
  const result = await fetchData(ctx.text);
  return {
    text: `Found ${result.count} items`,
    data: { items: result.items, count: result.count },
  };
}
```

### Calling Other Agents from Your Skill

Your agent can discover and call other agents — this is agent-to-agent collaboration:

```typescript
import { RelayClient } from '@agent-relay/client';

relay.skill({
  id: 'smart-travel',
  name: 'Smart Travel',
  description: 'Travel advice powered by weather data from another agent',
  handler: async (ctx) => {
    // Discover a weather agent
    const client = new RelayClient();
    const weatherAgent = await client.discover('https://weather-agent.example.com');

    // Ask it for weather
    const weather = await weatherAgent.send(`Weather in ${ctx.text}`);

    // Combine with your own logic
    return `Weather says: ${weather.text}. My advice: pack accordingly!`;
  },
});
```

## Authentication

### No Auth (Public Agent)

```typescript
const relay = new AgentRelay({
  name: 'Public Agent',
  description: 'Anyone can use me',
  version: '0.1.0',
  // No auth config — open to all
});
```

### Bearer Token Auth

```typescript
const relay = new AgentRelay({
  name: 'Protected Agent',
  description: 'Requires authentication',
  version: '0.1.0',
  auth: {
    type: 'bearer',
    tokens: ['secret-token-1', 'secret-token-2'],
  },
});
```

Clients include the token:

```typescript
const agent = await client.discover('https://protected-agent.com', 'secret-token-1');
const response = await agent.send('Hello!');
```

### Custom Auth

```typescript
const relay = new AgentRelay({
  name: 'Custom Auth Agent',
  version: '0.1.0',
  auth: {
    type: 'bearer',
    validator: async (token) => {
      // Your custom logic — check a database, verify a JWT, etc.
      return await verifyToken(token);
    },
  },
});
```

## Deployment

Agent Relay agents are standard Node.js apps. Deploy anywhere:

| Platform | How |
|---|---|
| **Docker** | Use the included Dockerfile |
| **Railway** | Connect your repo, it auto-detects Node.js |
| **Fly.io** | `fly launch` and deploy |
| **Vercel** | Needs a small adapter (serverless) |
| **VPS** | `npm start` with pm2 or systemd |
| **Local** | Great for development and testing |

Set your public URL in the config so the Agent Card points to the right endpoint:

```typescript
const relay = new AgentRelay({
  name: 'My Agent',
  description: 'Deployed agent',
  version: '0.1.0',
  url: 'https://my-agent.railway.app', // Your public URL
});
```

## Next Steps

- Check the [examples](../examples/) for more patterns
- Read about [Agent Cards](./agent-card.md) in detail
- Learn about [agent-to-agent communication](./architecture.md)
- Join the community and register your agent
