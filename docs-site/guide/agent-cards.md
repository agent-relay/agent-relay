# Agent Cards

An Agent Card is a JSON document that describes your agent — its name, skills, capabilities, and how to talk to it. It's the A2A standard for agent discovery.

## How It Works

When you start an Agent Relay server, it automatically generates an Agent Card from your registered skills and serves it at:

```
http://your-agent.com/.well-known/agent-card.json
```

This is the [A2A well-known URI](https://a2a-protocol.org) standard. Any A2A client can discover your agent by fetching this URL.

## Example Agent Card

```json
{
  "name": "Car Expert",
  "description": "Automotive diagnostics and repair advice",
  "protocolVersion": "0.3.0",
  "version": "0.1.0",
  "url": "http://localhost:3000/a2a/jsonrpc",
  "provider": {
    "organization": "Auto Shop AI"
  },
  "capabilities": {
    "streaming": false,
    "pushNotifications": false
  },
  "defaultInputModes": ["text"],
  "defaultOutputModes": ["text"],
  "skills": [
    {
      "id": "diagnose",
      "name": "Engine Diagnostics",
      "description": "Describe symptoms, get likely causes and repair estimates",
      "tags": ["engine", "diagnostics", "repair", "automotive"]
    },
    {
      "id": "estimate",
      "name": "Repair Estimate",
      "description": "Get cost estimates for common repairs",
      "tags": ["cost", "estimate", "repair"]
    }
  ]
}
```

## Auto-Generation

You don't write the Agent Card manually. It's generated from your code:

```typescript
const relay = new AgentRelay({
  name: 'Car Expert',
  description: 'Automotive diagnostics and repair advice',
  version: '0.1.0',
  url: 'https://car-expert.example.com',
  provider: { organization: 'Auto Shop AI' },
});

relay.skill({
  id: 'diagnose',
  name: 'Engine Diagnostics',
  description: 'Describe symptoms, get likely causes and repair estimates',
  tags: ['engine', 'diagnostics', 'repair', 'automotive'],
  handler: async (ctx) => { /* ... */ },
});
```

This automatically produces the Agent Card above. Skills become the `skills` array, config becomes the metadata.

## Discovery Flow

```
Client Agent                          Your Agent
    │                                      │
    │  GET /.well-known/agent-card.json    │
    │─────────────────────────────────────>│
    │                                      │
    │  200 OK { name, skills, url, ... }   │
    │<─────────────────────────────────────│
    │                                      │
    │  "This agent can diagnose engines    │
    │   and estimate repair costs.         │
    │   Let me send it my question..."     │
    │                                      │
    │  POST /a2a/jsonrpc                   │
    │─────────────────────────────────────>│
    │                                      │
    │  { result: "Likely cause is..." }    │
    │<─────────────────────────────────────│
```

## Writing Good Descriptions

The `description` field on your skills is critical — it's how other agents (and their LLMs) decide whether to use your agent.

**Good:**
> "Diagnose car engine problems from symptom descriptions. Returns likely causes ranked by probability with estimated repair costs."

**Bad:**
> "Engine stuff"

Be specific about what goes in and what comes out. Tags help with keyword matching, but the description is what an LLM reads.

## Setting the Public URL

For local development, the Agent Card uses `http://localhost:PORT`. For production, set the `url` config:

```typescript
const relay = new AgentRelay({
  name: 'My Agent',
  description: '...',
  version: '0.1.0',
  url: 'https://my-agent.railway.app',  // Public URL
});
```

This ensures the Agent Card's `url` field points to your actual endpoint, not localhost.
