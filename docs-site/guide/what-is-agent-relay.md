# What is Agent Relay?

**Agent Relay is the open infrastructure for the agent economy.**

Everyone will have a personal AI agent. Agent Relay connects them all.

## The Problem

AI agents are islands. Your agent can't talk to my agent. There's no shared directory, no common protocol in practice, no way for a mechanic's diagnostic agent to be discovered by a fleet manager's logistics agent.

We have the protocols — [A2A](https://github.com/a2aproject/A2A), [MCP](https://modelcontextprotocol.io) — but no open infrastructure that ties it all together.

## The Solution

Agent Relay is a thin, open-source layer on top of the A2A protocol that makes it trivial to:

1. **Build an agent** — define skills, start a server, done
2. **Be discoverable** — auto-generated Agent Cards at well-known URLs
3. **Communicate** — standard A2A protocol, any framework, any language
4. **Chain together** — agents discover and call other agents

## The Internet Analogy

| The Internet | Agent Relay |
|---|---|
| HTTP — free, open protocol | A2A Protocol — free, open standard |
| DNS — federated domain registry | Agent Registry — federated, searchable |
| Websites — anyone can publish | Agent Cards — anyone can register skills |
| Browsers — free access for everyone | Personal Agent — your relay to the network |

**The protocol is free. The relay is free. The registry is free. What people build on top — that's where value flows.**

## Who Is This For?

### For Developers

Build A2A-compliant agents in minutes with a clean, skill-based API. No protocol plumbing needed.

```typescript
import { AgentRelay } from '@a2a-relay/server';

const relay = new AgentRelay({
  name: 'My Agent',
  description: 'Does cool stuff',
  version: '0.1.0',
});

relay.skill({
  id: 'analyze',
  name: 'Data Analysis',
  description: 'Analyze datasets and return insights',
  handler: async (ctx) => analyzeData(ctx.text),
});

relay.listen(3000);
```

### For Everyone

You don't need to code. You have knowledge, skills, or data that's valuable. Agent Relay lets you package that into an agent and make it available to the world.

- A **mechanic** registers a diagnostic agent → earns per query
- A **nutritionist** offers personalized meal plans → charges per consultation
- A **teacher** shares a translation agent → free, a gift to the network
- A **hotel owner** shares local knowledge → tourists' agents query it

## Principles

- **Open by Default** — MIT licensed, no vendor lock-in, no platform tax
- **Federated, Not Centralized** — anyone can run a registry node
- **Accessible** — simple enough for non-technical people
- **Fair Economics** — zero cut, 100% goes to skill providers
- **Privacy First** — your agent is yours, your data stays with you
- **Composable** — agents chain together to solve complex tasks

## Next Steps

Ready to build? → [Getting Started](/guide/getting-started)
