# Types

All TypeScript types exported by `@a2a-relay/server` and `@a2a-relay/client`.

## Server Exports

```typescript
import {
  AgentRelay,           // Main class
  type AgentRelayConfig,
  type SkillDefinition,
  type SkillContext,
  type SkillResult,
  type SkillHandler,
  type MessagePart,
  type AuthConfig,
  type RelayEvents,
} from '@a2a-relay/server';
```

## Client Exports

```typescript
import {
  RelayClient,          // Main class
  RemoteAgent,          // Connected agent
  type AgentCard,
  type AgentSkill,
  type AgentResponse,
  type SendOptions,
  type MessagePart,
} from '@a2a-relay/client';
```

## Shared Types

### MessagePart

Used by both server and client:

```typescript
type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'data'; data: Record<string, unknown> }
  | { kind: 'file'; file: { name: string; mimeType: string; uri?: string; bytes?: string } };
```

## SkillHandler

```typescript
type SkillHandler = (context: SkillContext) => Promise<string | SkillResult>;
```

A skill handler receives a `SkillContext` and returns either:
- A `string` (shortcut for a text response)
- A `SkillResult` (text + data + file)
