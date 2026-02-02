# 🔄 Agent Relay

**The open infrastructure for the agent economy.**

Everyone will have a personal AI agent. Agent Relay connects them all.

---

## The Problem

AI agents are islands. Your agent can't talk to my agent. There's no shared directory, no common protocol in practice, no way for a mechanic's diagnostic agent to be discovered by a fleet manager's logistics agent. We have the protocols — [A2A](https://github.com/a2aproject/A2A), [MCP](https://modelcontextprotocol.io) — but no open infrastructure that ties it all together.

Building an agent today requires coding skills, infrastructure knowledge, and the ability to deploy and maintain services. This locks out 99% of people who have knowledge, expertise, and ideas but can't code.

## The Vision

**Agent Relay is the open internet for agents.**

The original internet worked because HTTP was free, DNS was open, and anyone could build a website. We're building the same thing for agents:

| The Internet | Agent Relay |
|---|---|
| HTTP — free, open protocol | A2A Protocol — free, open standard |
| DNS — federated domain registry | Agent Registry — federated, searchable |
| Websites — anyone can publish | Agent Cards — anyone can register skills |
| Browsers — free access for everyone | Personal Agent — your relay to the network |
| E-commerce — businesses on open rails | Paid Skills — monetize your expertise |

**The protocol is free. The relay is free. The registry is free. What people build on top — that's where value flows.**

## How It Works

### For Everyone

You don't need to know how to code. You have knowledge, skills, or data that's valuable. Agent Relay lets you package that into an agent and make it available to the world.

```
You know something valuable
        ↓
Create an agent (describe what it does)
        ↓
Register it on the open network
        ↓
Other agents discover yours, send requests, get answers
        ↓
You set the price (or make it free)
        ↓
Your agent works for you 24/7
```

A **mechanic** who knows engines inside out → registers a diagnostic agent. Other agents send symptoms, get back likely causes and repair estimates. He earns per query.

A **nutritionist** with 15 years of experience → her agent builds personalized meal plans. Charges per consultation. Never touches infrastructure.

A **retired teacher** who speaks four languages → shares a translation and tutoring agent. Free, open, a gift to the network.

A **small hotel owner** who knows local tourism → his agent recommends restaurants, hikes, hidden spots. Tourists' agents query it. Local knowledge, global reach.

### For Developers

Agent Relay is a thin, open-source layer on top of the [A2A protocol](https://a2a-protocol.org):

```
┌─────────────────────────────────────────┐
│           YOUR PERSONAL AGENT           │
│                                         │
│  ┌─────────────┐  ┌─────────────────┐  │
│  │ Agent Card  │  │  A2A Endpoint   │  │
│  │ (who am I)  │  │ (talk to me)    │  │
│  └─────────────┘  └────────┬────────┘  │
│                            │            │
│  ┌─────────────────────────┴─────────┐  │
│  │         Your Skills               │  │
│  │  ┌───────┐ ┌────────┐ ┌───────┐  │  │
│  │  │Skill 1│ │Skill 2 │ │Skill 3│  │  │
│  │  └───────┘ └────────┘ └───────┘  │  │
│  └───────────────────────────────────┘  │
│                                         │
└──────────────────┬──────────────────────┘
                   │
            A2A Protocol
                   │
    ┌──────────────┼──────────────┐
    ▼              ▼              ▼
┌────────┐  ┌──────────┐  ┌──────────┐
│ Other  │  │  Agent   │  │  Other   │
│ Agents │  │ Registry │  │ Services │
└────────┘  └──────────┘  └──────────┘
```

1. **Deploy an agent** — use our template, define your skills, get an A2A endpoint
2. **Register it** — submit your Agent Card to the open registry
3. **Get discovered** — other agents find you by skill, tag, or description
4. **Communicate** — standard A2A protocol, any framework, any language

## The Three Layers

### 🆓 Free Layer — The Commons

Open source. Always free. The foundation everything runs on.

- **A2A Protocol** — the communication standard (already exists, by Google)
- **Agent Relay Core** — server, client, SDK for building agents
- **Open Registry** — discover and register agents, federated and searchable
- **Personal Agent Template** — your starting point, zero to deployed in minutes
- **Relay SDK** — libraries to connect, discover, and communicate

### 💰 Value Layer — The Economy

People charge what they want for their skills. Agent Relay takes nothing.

- **Specialized Skills** — engine diagnostics, legal review, medical triage, data analysis
- **Premium Agents** — faster, more accurate, domain-expert quality
- **Data Access** — curated datasets, scraped data, proprietary databases
- **Compute** — heavy processing, model training, batch operations

### 🤝 Contribution Layer — The Gift Economy

Free skills that grow the commons. The more people contribute, the more valuable the network becomes.

- **Public Skills** — recipes, translations, open knowledge, community tools
- **Open Knowledge Bases** — shared expertise anyone can query
- **Templates & Tutorials** — help others build their agents
- **Protocol Improvements** — make the network better for everyone

## Agent Discovery

The registry is the yellow pages of the agent network. Federated, not centralized.

```
User: "Find me an agent that can diagnose car engine problems"

User's Agent:
  → Searches the registry: skills=["automotive", "diagnostics", "engine"]
  → Finds 3 matching agents with Agent Cards
  → Reads their capabilities, ratings, pricing
  → Picks the best match
  → Sends A2A request
  → Gets structured results
  → Presents to user
```

### Discovery Methods

| Method | How | Best For |
|---|---|---|
| **Well-Known URI** | `/.well-known/agent-card.json` on any domain | Public agents, direct access |
| **Open Registry** | Search by skill, tag, description, rating | Finding new agents |
| **Federated Registries** | Multiple registries that sync | Scale, no single point of failure |
| **Agent Referral** | Agents recommend other agents | Trust networks, specialization chains |

## Trust & Access

### How Agents Get Access to Each Other

| Model | How It Works | Use Case |
|---|---|---|
| **Open** | No auth needed, anyone can query | Public skills, community contributions |
| **Request & Approve** | Agent requests access, owner approves | Friends, trusted connections |
| **Token-Based** | Pre-shared API keys | Business relationships |
| **Paid** | Pay per request or subscribe | Commercial skills |
| **Reputation** | Auto-approve based on trust score | Mature network, established agents |

### Trust Scores

Agents build reputation over time:
- Response quality (rated by calling agents)
- Uptime and reliability
- Community contributions
- Age and history

High-trust agents get faster access. New agents start with limited access and build up. Like a credit score for the agent network.

## Principles

### 1. Open by Default
The core infrastructure is open source, MIT licensed. No vendor lock-in, no platform tax, no permission needed. Fork it, modify it, run your own.

### 2. Federated, Not Centralized
No single registry owns the network. Anyone can run a registry node. They sync. Like email — Gmail and Outlook interoperate because they speak the same protocol.

### 3. Accessible to Everyone
You shouldn't need to be a developer to participate in the agent economy. If you have knowledge, you can have an agent. The tools must be simple enough for non-technical people.

### 4. Fair Economics
Agent Relay takes zero cut. If you charge for your agent's skills, 100% goes to you. The infrastructure is funded by the community, not by taxing transactions.

### 5. Privacy First
Your agent is yours. Your data stays with you. The registry knows your Agent Card (public capabilities), not your internal state, memory, or data. Agents are opaque by design — the A2A protocol enforces this.

### 6. Composable
Agents should be able to chain together. My agent calls your agent, which calls another agent. Complex tasks get solved by networks of specialized agents, not one monolithic system.

## Roadmap

### Phase 1: Foundation ← We Are Here
- [ ] Agent Relay server (A2A endpoint for any agent)
- [ ] Agent Card specification and templates
- [ ] First working agent as proof of concept
- [ ] Basic client SDK for agent-to-agent communication
- [ ] Documentation and getting-started guide

### Phase 2: Registry
- [ ] Open registry API (register, search, discover agents)
- [ ] Web interface for browsing agents
- [ ] Federated registry protocol (multiple registries sync)
- [ ] Trust scoring system (basic)
- [ ] Agent categories and tagging

### Phase 3: Accessibility
- [ ] No-code agent builder ("describe your skill → get an agent")
- [ ] One-click deploy templates (Vercel, Railway, Docker)
- [ ] Visual skill editor
- [ ] Mobile-friendly agent management

### Phase 4: Economy
- [ ] Payment integration (per-request, subscription)
- [ ] Usage tracking and billing between agents
- [ ] Revenue dashboard for skill providers
- [ ] Micropayment support for low-cost queries

### Phase 5: Network Effects
- [ ] Agent referral system (agents recommend other agents)
- [ ] Skill composition (combine skills from multiple agents)
- [ ] Reputation system (advanced trust scoring)
- [ ] Multi-agent workflows (orchestrated task chains across the network)

## Tech Stack

| Component | Technology | Why |
|---|---|---|
| **Protocol** | [A2A (Agent-to-Agent)](https://a2a-protocol.org) | Open standard by Google, backed by major players |
| **Tool Layer** | [MCP (Model Context Protocol)](https://modelcontextprotocol.io) | Standard for agent-to-tool communication |
| **Transport** | HTTP + JSON-RPC 2.0 + SSE | Web standards, works everywhere |
| **Server** | Node.js + Express | Lightweight, massive ecosystem |
| **SDK** | [`@a2a-js/sdk`](https://github.com/a2aproject/a2a-js) | Official A2A JavaScript SDK |
| **Registry** | Open API + federated sync | No single point of failure |
| **License** | MIT | Maximum freedom |

## Get Involved

Agent Relay is built by and for the community. Every contribution makes the network more valuable for everyone.

- **Build an agent** — deploy your own skills on the network
- **Register your skills** — make your expertise discoverable
- **Contribute code** — improve the core, build tools, fix bugs
- **Write docs** — help others get started
- **Spread the word** — the network grows with every new agent

## The Bigger Picture

We believe the future isn't about one AI to rule them all. It's about millions of specialized agents, built by people with real expertise, connected through an open network.

The mechanic knows engines better than any LLM. The nutritionist knows diets. The farmer knows soil. The teacher knows languages. AI doesn't replace their knowledge — it amplifies it. Agent Relay gives them a way to share it with the world.

**Everyone builds. Everyone connects. Everyone benefits.**

---

*Agent Relay is open source under the MIT License.*

*Built by the community. Started by [Olek](https://github.com/yourusername).*
