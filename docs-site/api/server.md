# @a2a-relay/server

The server package for building A2A-compliant agents.

```bash
npm install @a2a-relay/server
```

## AgentRelay

The main class. Create an instance, register skills, start listening.

### Constructor

```typescript
import { AgentRelay } from '@a2a-relay/server';

const relay = new AgentRelay(config: AgentRelayConfig);
```

#### AgentRelayConfig

| Option | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | *required* | Agent name |
| `description` | `string` | *required* | What your agent does |
| `version` | `string` | *required* | Semantic version |
| `protocolVersion` | `string` | `'0.3.0'` | A2A protocol version |
| `port` | `number` | `3000` | Listen port |
| `url` | `string` | — | Public URL (used in Agent Card) |
| `provider` | `{ organization: string, url?: string }` | — | Who runs this agent |
| `auth` | [`AuthConfig`](#authconfig) | — | Authentication config |
| `streaming` | `boolean` | `false` | Enable streaming support |

### relay.skill(definition)

Register a skill. Returns `this` for chaining.

```typescript
relay
  .skill({ id: 'a', name: 'A', description: '...', handler: async (ctx) => '...' })
  .skill({ id: 'b', name: 'B', description: '...', handler: async (ctx) => '...' });
```

See [SkillDefinition](#skilldefinition) for all fields.

### relay.listen(port?)

Start the server. Returns a Promise that resolves when listening.

```typescript
await relay.listen();       // Uses config port (default 3000)
await relay.listen(8080);   // Override port
```

### relay.stop()

Stop the server gracefully.

```typescript
await relay.stop();
```

### relay.getApp()

Get the underlying Express app for custom middleware or routes.

```typescript
const app = relay.getApp();
app.use(cors());
app.get('/custom', (req, res) => res.json({ hello: 'world' }));
```

## Types

### SkillDefinition

```typescript
interface SkillDefinition {
  id: string;                    // Unique skill ID
  name: string;                  // Human-readable name
  description: string;           // What this skill does
  tags?: string[];               // Searchable tags
  examples?: string[];           // Example queries
  inputModes?: string[];         // Accepted input types (default: ['text'])
  outputModes?: string[];        // Output types (default: ['text'])
  handler: SkillHandler;         // Your logic
}
```

### SkillContext

Passed to your skill handler:

```typescript
interface SkillContext {
  text: string;                  // Message text
  parts: MessagePart[];          // Raw message parts
  taskId?: string;               // Task ID (long-running ops)
  contextId?: string;            // Context for multi-turn
  progress: (status: string) => void;  // Progress updates
}
```

### SkillResult

Return from your handler (or just return a string):

```typescript
interface SkillResult {
  text?: string;
  data?: Record<string, unknown>;
  file?: {
    name: string;
    mimeType: string;
    uri?: string;
    bytes?: string;              // Base64
  };
}
```

### AuthConfig

```typescript
interface AuthConfig {
  type: 'bearer' | 'none';
  tokens?: string[];                              // Valid tokens
  validator?: (token: string) => boolean | Promise<boolean>;  // Custom validator
}
```

### MessagePart

```typescript
type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'data'; data: Record<string, unknown> }
  | { kind: 'file'; file: { name: string; mimeType: string; uri?: string; bytes?: string } };
```

## Endpoints

Every Agent Relay server exposes:

| Endpoint | Method | Description |
|---|---|---|
| `/.well-known/agent-card.json` | GET | A2A Agent Card (auto-generated) |
| `/agent-card` | GET | Alias for Agent Card |
| `/a2a/jsonrpc` | POST | A2A JSON-RPC endpoint |
| `/a2a/rest/message/send` | POST | REST alternative |
| `/health` | GET | Health check |
