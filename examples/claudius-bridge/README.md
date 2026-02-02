# Claudius A2A Bridge

Exposes **Claudius** (a Clawdbot-powered AI companion) as a standard A2A agent with built-in security.

## How It Works

```
A2A Client  →  Bridge Server  →  Clawdbot Gateway (WebSocket)  →  Claudius (AI)
            ←  (auth + rate  ←                                  ←
                 limiting)
```

## Skills

- **Ask Claudius** — general Q&A, brainstorming, analysis
- **Web Research** — search the web and get summarized answers
- **Code Help** — code review, debugging, programming assistance

## Security

| Layer | Protection | Default |
|---|---|---|
| **Auth** | Bearer token — only agents with a valid token can send messages | Off (set `BRIDGE_TOKENS`) |
| **Rate Limit** | Per-IP request throttling | 10 req/min |
| **Daily Cap** | Total requests per day across all callers | 500/day |
| **Message Limit** | Max message text length | 5,000 chars |
| **Request Size** | Max body size | 10 KB |
| **Kill Switch** | Instantly disable all A2A endpoints | Via admin API |

## Run

```bash
# Make sure Clawdbot gateway is running
clawdbot gateway start

# Start with auth (recommended)
GATEWAY_TOKEN=gw-token \
BRIDGE_TOKENS=client-token-1,client-token-2 \
ADMIN_TOKEN=my-admin-secret \
pnpm start
```

## Configuration

| Env Var | Default | Description |
|---|---|---|
| `GATEWAY_URL` | `ws://127.0.0.1:18789` | Clawdbot gateway WebSocket URL |
| `GATEWAY_TOKEN` | `undefined` | Gateway auth token |
| `BRIDGE_PORT` | `3001` | Port for the A2A server |
| `PUBLIC_URL` | — | Public URL for the Agent Card |
| `BRIDGE_TOKENS` | — | Comma-separated auth tokens for A2A clients |
| `ADMIN_TOKEN` | — | Token for admin endpoints (stats, kill switch) |
| `RATE_LIMIT` | `10` | Max requests per IP per window |
| `RATE_WINDOW` | `60000` | Rate limit window in ms |
| `DAILY_CAP` | `500` | Max requests per day |
| `MAX_MESSAGE_LENGTH` | `5000` | Max message text length in chars |

## Admin API

All admin endpoints require `Authorization: Bearer <ADMIN_TOKEN>`.

```bash
# View stats
curl http://localhost:3001/admin/stats -H 'Authorization: Bearer my-admin-secret'

# Disable (kill switch)
curl -X POST http://localhost:3001/admin/disable -H 'Authorization: Bearer my-admin-secret'

# Re-enable
curl -X POST http://localhost:3001/admin/enable -H 'Authorization: Bearer my-admin-secret'
```

## Client Usage

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();
const claudius = await client.discover('http://localhost:3001', 'client-token-1');
const response = await claudius.send('What is the A2A protocol?');
console.log(response.text);
```
