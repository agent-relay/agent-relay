# 🔄 My Agent — Agent Relay Starter Template

Your own AI agent on the open agent network. Fork this, add your skills, deploy.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Edit your agent's identity
#    → agent.config.json (name, description)

# 3. Add your skills
#    → skills/ folder (see skills/echo.ts for the pattern)

# 4. Register skills in agent.ts

# 5. Run!
npm start
```

Your agent is now discoverable at:
- **Agent Card:** http://localhost:3000/.well-known/agent-card.json
- **A2A Endpoint:** http://localhost:3000/a2a/jsonrpc
- **Health:** http://localhost:3000/health

## Creating a Skill

A skill is a function your agent can perform. Create a new file in `skills/`:

```typescript
// skills/my-skill.ts
import type { SkillDefinition } from '@agent-relay/server';

export const mySkill: SkillDefinition = {
  id: 'my-skill',
  name: 'My Skill',
  description: 'Describe what this skill does — other agents read this!',
  tags: ['relevant', 'tags'],
  examples: ['Example query 1', 'Example query 2'],

  handler: async (ctx) => {
    // ctx.text — the user's message
    // Do your thing here — call APIs, query databases, run logic
    const result = doSomethingWith(ctx.text);
    return result;
  },
};
```

Then register it in `agent.ts`:

```typescript
import { mySkill } from './skills/my-skill.js';
relay.skill(mySkill);
```

## Talking to Other Agents

Your agent can discover and call other agents:

```typescript
import { RelayClient } from '@agent-relay/client';

const client = new RelayClient();
const other = await client.discover('https://other-agent.com');
const response = await other.send('Hello from my agent!');
```

## Deploy

### Docker
```bash
docker build -t my-agent .
docker run -p 3000:3000 my-agent
```

### Railway / Fly.io / Any Node.js host
Just deploy as a standard Node.js app. The agent listens on the port defined in `agent.config.json`.

## Learn More

- [Agent Relay](https://github.com/agent-relay/agent-relay) — The open infrastructure for the agent economy
- [A2A Protocol](https://a2a-protocol.org) — The communication standard
