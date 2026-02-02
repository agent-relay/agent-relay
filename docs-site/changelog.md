# Changelog

## v0.1.0 (2026-02-02)

🎉 **Initial Release**

### @a2a-relay/server
- `AgentRelay` class — build A2A agents with a skill-based API
- Auto-generated Agent Cards at `/.well-known/agent-card.json`
- JSON-RPC and REST endpoints
- Automatic skill routing
- Bearer token and custom auth
- Express integration (custom middleware, routes)

### @a2a-relay/client
- `RelayClient` — discover agents via well-known URLs
- `RemoteAgent` — send text and structured data
- Skill inspection (`hasSkill`, `skillsByTag`)
- Multi-turn conversations via `contextId`
- Auth support (per-client, per-request)
