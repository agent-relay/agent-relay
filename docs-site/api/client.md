# @a2a-relay/client

The client package for discovering and communicating with A2A agents.

```bash
npm install @a2a-relay/client
```

## RelayClient

The main client class.

### Constructor

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();
const client = new RelayClient({ token: 'default-token' });
```

| Option | Type | Description |
|---|---|---|
| `token` | `string` | Default bearer token for all requests |

### client.discover(url, token?)

Discover an agent by fetching its Agent Card. Returns a [`RemoteAgent`](#remoteagent).

```typescript
const agent = await client.discover('https://some-agent.com');
const agent = await client.discover('https://private-agent.com', 'my-token');
```

Fetches `/.well-known/agent-card.json` from the given URL.

### client.connect(card, token?)

Create a RemoteAgent from a known Agent Card (skips the HTTP discovery fetch).

```typescript
const agent = client.connect({
  name: 'Known Agent',
  url: 'https://agent.com/a2a/jsonrpc',
  skills: [{ id: 'greet', name: 'Greeting', description: 'Say hello' }],
});
```

## RemoteAgent

A connected agent you can send messages to.

### Properties

| Property | Type | Description |
|---|---|---|
| `card` | `AgentCard` | The agent's full card |
| `baseUrl` | `string` | The agent's base URL |
| `endpointUrl` | `string` | The resolved A2A endpoint URL |

### agent.send(text, options?)

Send a text message. Returns [`AgentResponse`](#agentresponse).

```typescript
const response = await agent.send('Hello!');
console.log(response.text);
```

#### SendOptions

| Option | Type | Description |
|---|---|---|
| `token` | `string` | Per-request auth token |
| `contextId` | `string` | Context ID for multi-turn |

### agent.sendData(data, options?)

Send structured data. Returns [`AgentResponse`](#agentresponse).

```typescript
const response = await agent.sendData({
  type: 'query',
  filters: { category: 'electronics' },
});
```

### agent.hasSkill(id)

Check if the agent has a specific skill.

```typescript
if (agent.hasSkill('translate')) {
  const response = await agent.send('Translate "hello" to French');
}
```

### agent.skillsByTag(tag)

Get all skills matching a tag.

```typescript
const diagnosticSkills = agent.skillsByTag('diagnostics');
```

## Types

### AgentCard

```typescript
interface AgentCard {
  name: string;
  description?: string;
  url: string;                   // A2A endpoint URL
  version?: string;
  protocolVersion?: string;
  provider?: { organization: string; url?: string };
  capabilities?: { streaming?: boolean; pushNotifications?: boolean };
  authentication?: { schemes: string[] };
  skills: AgentSkill[];
}
```

### AgentSkill

```typescript
interface AgentSkill {
  id: string;
  name: string;
  description: string;
  tags?: string[];
  examples?: string[];
}
```

### AgentResponse

```typescript
interface AgentResponse {
  text: string;                          // Combined text from all text parts
  data?: Record<string, unknown>;        // Structured data (if any)
  parts: MessagePart[];                  // Raw A2A message parts
  messageId: string;                     // Response message ID
  contextId?: string;                    // Context ID for multi-turn
}
```
