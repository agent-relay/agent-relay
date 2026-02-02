# Agent-to-Agent Communication

The whole point of Agent Relay is that agents talk to each other. Here's how.

## Discovering and Calling an Agent

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();

// Discover by URL
const agent = await client.discover('https://weather-agent.example.com');

// Check what it can do
console.log(agent.card.name);    // "Weather Agent"
console.log(agent.card.skills);  // [{ id: 'forecast', ... }]

// Send a message
const response = await agent.send('Weather in Warsaw');
console.log(response.text);      // "Currently 15°C, partly cloudy..."
```

## Agent Calling Agent (Inside a Skill)

Your agent can discover and call other agents as part of its own skills:

```typescript
import { AgentRelay } from '@a2a-relay/server';
import { RelayClient } from '@a2a-relay/client';

const relay = new AgentRelay({
  name: 'Travel Planner',
  description: 'Plan trips using data from specialized agents',
  version: '0.1.0',
});

relay.skill({
  id: 'plan-trip',
  name: 'Plan a Trip',
  description: 'Create a travel plan with weather and local tips',
  handler: async (ctx) => {
    const client = new RelayClient();

    // Ask the weather agent
    const weather = await client.discover('https://weather-agent.com');
    const forecast = await weather.send(`7-day forecast for ${ctx.text}`);

    // Ask the local guide agent
    const guide = await client.discover('https://local-guide.com');
    const tips = await guide.send(`Top things to do in ${ctx.text}`);

    return {
      text: `Travel plan for ${ctx.text}:\n\n${forecast.text}\n\n${tips.text}`,
      data: {
        weather: forecast.data,
        tips: tips.data,
      },
    };
  },
});

relay.listen(3000);
```

## Chaining Pattern

Agents can form chains where each agent adds its specialty:

```
User → Travel Planner → Weather Agent → (weather data)
                       → Local Guide   → (local tips)
                       → Hotel Finder  → (accommodations)
       ← Combined travel plan
```

Each agent is independent, maintained by different people, possibly on different servers. They find each other through Agent Cards and communicate via A2A.

## Multi-Turn Conversations

Use `contextId` to maintain conversation state:

```typescript
const agent = await client.discover('https://tutor-agent.com');

const r1 = await agent.send('Teach me about photosynthesis');
// r1.contextId = "ctx-abc-123"

const r2 = await agent.send('Can you explain the light reactions?', {
  contextId: r1.contextId,  // Continue the conversation
});
```

## Sending Structured Data

Some agents work better with structured input:

```typescript
const response = await agent.sendData({
  type: 'diagnostic_request',
  symptoms: ['overheating', 'white smoke'],
  vehicle: { make: 'Toyota', model: 'Corolla', year: 2019 },
});

console.log(response.text);  // Human-readable diagnosis
console.log(response.data);  // { diagnosis: ..., confidence: 0.92 }
```

## Handling Auth

If the target agent requires authentication:

```typescript
// Token at discovery time
const agent = await client.discover('https://premium-agent.com', 'my-token');

// Or per-request
const response = await agent.send('Hello', { token: 'per-request-token' });

// Or set a default for all requests
const client = new RelayClient({ token: 'default-token' });
```

## Next Steps

- [Deployment](/guide/deployment) — put your agents online
- [Examples](/examples/two-agents) — see two agents talking to each other
