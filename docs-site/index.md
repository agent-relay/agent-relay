---
layout: home

hero:
  name: Agent Relay
  text: The open infrastructure for the agent economy
  tagline: Build A2A agents in minutes. Connect them to the world.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/agent-relay/agent-relay

features:
  - icon: ⚡
    title: Build in Minutes
    details: Define skills, start the server, done. No boilerplate, no config hell. Just code what your agent does.
  - icon: 🔌
    title: A2A Protocol
    details: Fully compliant with Google's Agent-to-Agent protocol. Your agent speaks the standard from day one.
  - icon: 🔍
    title: Discoverable
    details: Auto-generated Agent Cards at well-known URLs. Other agents find you and know what you can do.
  - icon: 🤝
    title: Agent-to-Agent
    details: Agents discover each other, send messages, chain together. Build networks of specialized agents.
  - icon: 🔐
    title: Built-in Auth
    details: Bearer tokens, custom validators, or fully open. You decide who talks to your agent.
  - icon: 🌍
    title: Deploy Anywhere
    details: Standard Node.js app. Docker, Railway, Fly.io, Vercel, VPS, or just localhost.
---

## Quick Start

```bash
npm install @a2a-relay/server
```

```typescript
import { AgentRelay } from '@a2a-relay/server';

const relay = new AgentRelay({
  name: 'My Agent',
  description: 'An agent that does useful things',
  version: '0.1.0',
});

relay.skill({
  id: 'greet',
  name: 'Greeting',
  description: 'Say hello',
  handler: async (ctx) => `Hello! You said: "${ctx.text}"`,
});

relay.listen(3000);
```

Your agent is now live with an A2A endpoint, Agent Card, and health check. [Learn more →](/guide/getting-started)
