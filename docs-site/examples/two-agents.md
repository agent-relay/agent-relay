# Two Agents Talking

This example shows the core vision of Agent Relay: **independent agents discovering each other and collaborating**.

A Travel Agent consults a Weather Agent to give you packing advice. Each runs on its own port, maintained independently.

## Weather Agent (Port 4001)

```typescript
import { AgentRelay } from '@a2a-relay/server';

const relay = new AgentRelay({
  name: 'Weather Agent',
  description: 'Provides weather data for any city',
  version: '0.1.0',
});

relay.skill({
  id: 'forecast',
  name: 'Weather Forecast',
  description: 'Get current weather and forecast for a city',
  tags: ['weather', 'forecast', 'temperature'],
  handler: async (ctx) => {
    // In production, call a real weather API
    const city = ctx.text.match(/\b(tokyo|paris|london|reykjavik|rio)\b/i)?.[1] || 'unknown';
    const data = getWeatherData(city);
    return {
      text: `${city}: ${data.temp}°C, ${data.condition}`,
      data,
    };
  },
});

relay.listen(4001);
```

## Travel Agent (Port 4002)

The Travel Agent **discovers** the Weather Agent and calls it:

```typescript
import { AgentRelay } from '@a2a-relay/server';
import { RelayClient } from '@a2a-relay/client';

const relay = new AgentRelay({
  name: 'Travel Planner',
  description: 'Travel advice with real weather data',
  version: '0.1.0',
});

relay.skill({
  id: 'pack',
  name: 'Packing Advice',
  description: 'What to pack for a trip based on weather',
  tags: ['travel', 'packing', 'trip'],
  handler: async (ctx) => {
    // Discover the weather agent
    const client = new RelayClient();
    const weather = await client.discover('http://localhost:4001');

    // Ask it for weather data
    const forecast = await weather.send(ctx.text);

    // Combine weather data with travel logic
    const temp = forecast.data?.temp as number;
    const items = temp < 10
      ? ['warm coat', 'thermal underwear', 'gloves', 'beanie']
      : temp < 20
      ? ['light jacket', 'layers', 'umbrella']
      : ['sunscreen', 'shorts', 'sunglasses', 'hat'];

    return `Based on the weather (${forecast.text}), pack: ${items.join(', ')}`;
  },
});

relay.listen(4002);
```

## The Demo Client

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();

// Discover and talk to the Travel Agent
const travel = await client.discover('http://localhost:4002');
const response = await travel.send('I am traveling to Tokyo, what should I pack?');
console.log(response.text);
// → "Based on the weather (Tokyo: 22°C, partly cloudy), pack: sunscreen, shorts, sunglasses, hat"
```

## Run It

```bash
# Terminal 1 — Weather Agent
npx tsx weather-agent.ts

# Terminal 2 — Travel Agent
npx tsx travel-agent.ts

# Terminal 3 — Client
npx tsx demo.ts
```

## What's Happening

```
You → Travel Agent → discovers Weather Agent via Agent Card
                   → asks "weather in Tokyo?" via A2A protocol
                   ← gets structured weather data
     ← combines weather + travel logic → packing list
```

Two independent agents. Different ports. Could be different servers, different teams, different countries. They find each other through Agent Cards and communicate via A2A.

This is Agent Relay.
