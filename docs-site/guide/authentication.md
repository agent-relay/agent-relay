# Authentication

Control who can talk to your agent. Agent Relay supports open access, bearer tokens, and custom validators.

## No Auth (Public)

By default, your agent is open — anyone can send messages:

```typescript
const relay = new AgentRelay({
  name: 'Public Agent',
  description: 'Open to all',
  version: '0.1.0',
  // No auth config
});
```

## Bearer Token

Require a specific token to access your agent:

```typescript
const relay = new AgentRelay({
  name: 'Protected Agent',
  description: 'Requires authentication',
  version: '0.1.0',
  auth: {
    type: 'bearer',
    tokens: ['token-abc-123', 'token-def-456'],
  },
});
```

Clients include the token in the `Authorization` header:

```bash
curl -X POST http://localhost:3000/a2a/jsonrpc \
  -H 'Authorization: Bearer token-abc-123' \
  -H 'Content-Type: application/json' \
  -d '{ ... }'
```

With the client SDK:

```typescript
const agent = await client.discover('https://protected-agent.com', 'token-abc-123');
const response = await agent.send('Hello!');
```

## Custom Validator

For advanced auth (JWT, database lookup, OAuth), use a validator function:

```typescript
const relay = new AgentRelay({
  name: 'Custom Auth Agent',
  description: 'JWT-protected',
  version: '0.1.0',
  auth: {
    type: 'bearer',
    validator: async (token) => {
      // Verify JWT
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        return true;
      } catch {
        return false;
      }
    },
  },
});
```

The validator receives the token string (with `Bearer ` prefix stripped) and returns `true` or `false`.

## Agent Card Authentication Field

When auth is configured, the Agent Card automatically includes an `authentication` section:

```json
{
  "name": "Protected Agent",
  "authentication": {
    "schemes": ["Bearer"]
  },
  "skills": [...]
}
```

This tells discovering agents that they need a token to communicate.

## Auth on Discovery vs. Messages

- The **Agent Card endpoint** (`/.well-known/agent-card.json`) is always public — agents need to read it to know auth is required
- The **A2A endpoints** (`/a2a/jsonrpc`, `/a2a/rest/*`) are protected by auth
- The **health endpoint** (`/health`) is always public
