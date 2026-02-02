# Deployment

Agent Relay agents are standard Node.js apps. Deploy anywhere you'd deploy a Node server.

## Set Your Public URL

Before deploying, set the `url` config so your Agent Card points to the right place:

```typescript
const relay = new AgentRelay({
  name: 'My Agent',
  description: '...',
  version: '0.1.0',
  url: 'https://my-agent.railway.app',  // Your public URL
});
```

## Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["node", "dist/agent.js"]
```

```bash
docker build -t my-agent .
docker run -p 3000:3000 my-agent
```

## Railway

1. Push your code to GitHub
2. Connect your repo on [railway.app](https://railway.app)
3. Railway auto-detects Node.js and deploys
4. Set `url` to your Railway domain

## Fly.io

```bash
fly launch
fly deploy
```

## VPS (with pm2)

```bash
npm install -g pm2
npm run build
pm2 start dist/agent.js --name my-agent
pm2 save
pm2 startup
```

## Environment Variables

Use environment variables for secrets:

```typescript
const relay = new AgentRelay({
  name: 'My Agent',
  description: '...',
  version: '0.1.0',
  url: process.env.AGENT_URL,
  auth: {
    type: 'bearer',
    tokens: [process.env.API_TOKEN],
  },
});
```

## Health Checks

Every Agent Relay server exposes `/health`:

```json
{
  "status": "ok",
  "agent": "My Agent",
  "skills": ["greet", "time"]
}
```

Use this for load balancer health checks, uptime monitoring, etc.

## Verify Your Deployment

```bash
# Check the Agent Card
curl https://your-agent.com/.well-known/agent-card.json | jq

# Send a test message
curl -X POST https://your-agent.com/a2a/jsonrpc \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": "1",
    "method": "message/send",
    "params": {
      "message": {
        "kind": "message",
        "messageId": "test-1",
        "role": "user",
        "parts": [{"kind": "text", "text": "Hello!"}]
      }
    }
  }'
```
