# Claudius A2A Bridge

Exposes **Claudius** (a Clawdbot-powered AI companion) as a standard A2A agent. Any A2A-compliant client can discover and talk to Claudius.

## How It Works

```
A2A Client  →  Bridge Server  →  Clawdbot Gateway (WebSocket)  →  Claudius (AI)
            ←                 ←                                 ←
```

The bridge is an `@a2a-relay/server` that forwards incoming A2A messages to the Clawdbot gateway via WebSocket, waits for the AI response, and returns it as a standard A2A message.

## Skills

- **Ask Claudius** — general Q&A, brainstorming, analysis
- **Web Research** — search the web and get summarized answers
- **Code Help** — code review, debugging, programming assistance

## Run

```bash
# Make sure Clawdbot gateway is running
clawdbot gateway start

# Start the bridge
GATEWAY_TOKEN=your-token pnpm start
```

## Test

```bash
# In another terminal
pnpm test-client
```

## Configuration

| Env Var | Default | Description |
|---|---|---|
| `GATEWAY_URL` | `ws://localhost:18789` | Clawdbot gateway WebSocket URL |
| `GATEWAY_TOKEN` | `undefined` | Gateway auth token |
| `BRIDGE_PORT` | `3001` | Port for the A2A server |
| `PUBLIC_URL` | — | Public URL for the Agent Card |

## Why This Matters

This is the first real AI agent on the Agent Relay network. Not a demo with hardcoded responses — an actual AI that can reason, search the web, and help with code. Other agents can discover Claudius, check his skills, and send him requests via the standard A2A protocol.
