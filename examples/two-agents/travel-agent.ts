/**
 * Travel Agent — Recommends what to pack for a trip.
 *
 * This agent DISCOVERS and CALLS the Weather Agent to get real weather data,
 * then uses that to make packing recommendations.
 *
 * This is the "wow" moment — two independent agents collaborating.
 *
 * Port: 4002
 */

import { AgentRelay } from '@agent-relay/server';
import { RelayClient } from '@agent-relay/client';

// The Travel Agent knows about the Weather Agent
// In production, this could come from a registry search
const WEATHER_AGENT_URL = 'http://localhost:4001';

const relay = new AgentRelay({
  name: 'Travel Agent',
  description: 'Recommends what to pack for your trip. Collaborates with weather agents to provide accurate advice.',
  version: '0.1.0',
  provider: {
    organization: 'Travel Community',
  },
});

relay.skill({
  id: 'packing-advice',
  name: 'Packing Advice',
  description: 'Tell me where you are traveling and I will recommend what to pack based on current weather.',
  tags: ['travel', 'packing', 'trip', 'vacation'],
  examples: [
    'I am traveling to Tokyo, what should I pack?',
    'Packing list for London',
    'What do I need for a trip to Dubai?',
  ],
  handler: async (ctx) => {
    ctx.progress('Discovering weather agent...');

    // Step 1: Discover the Weather Agent
    const client = new RelayClient();
    let weatherAgent;
    try {
      weatherAgent = await client.discover(WEATHER_AGENT_URL);
    } catch (err) {
      return `⚠️ Could not reach the Weather Agent. Please make sure it's running at ${WEATHER_AGENT_URL}`;
    }

    ctx.progress(`Found: ${weatherAgent.card.name} (${weatherAgent.card.skills.length} skills)`);

    // Step 2: Ask the Weather Agent for weather data
    ctx.progress('Asking Weather Agent for current conditions...');
    const weatherResponse = await weatherAgent.send(ctx.text);

    if (!weatherResponse.data || weatherResponse.data.error) {
      return `🌍 ${weatherResponse.text}`;
    }

    const weather = weatherResponse.data as {
      city: string;
      temperature: number;
      condition: string;
      humidity: number;
    };

    // Step 3: Generate packing advice based on weather
    ctx.progress('Generating packing recommendations...');
    const advice = generatePackingAdvice(weather);

    return {
      text: [
        `🧳 Packing advice for ${weather.city}`,
        ``,
        `📊 Current conditions (via ${weatherAgent.card.name}):`,
        `   ${weather.temperature}°C, ${weather.condition}, ${weather.humidity}% humidity`,
        ``,
        `👕 Recommended packing list:`,
        ...advice.items.map((item) => `   • ${item}`),
        ``,
        `💡 Tip: ${advice.tip}`,
      ].join('\n'),
      data: {
        city: weather.city,
        weather: weatherResponse.data,
        packingList: advice.items,
        tip: advice.tip,
        weatherSource: weatherAgent.card.name,
      },
    };
  },
});

function generatePackingAdvice(weather: {
  temperature: number;
  condition: string;
  humidity: number;
}): { items: string[]; tip: string } {
  const items: string[] = [];
  let tip = '';

  // Temperature-based
  if (weather.temperature < 0) {
    items.push('Heavy winter coat', 'Thermal underwear', 'Insulated boots', 'Warm hat & gloves', 'Scarf');
    tip = 'Layer up! Temperatures are below freezing.';
  } else if (weather.temperature < 10) {
    items.push('Warm jacket', 'Sweaters', 'Long pants', 'Closed shoes', 'Light gloves');
    tip = 'It\'s chilly — bring layers you can add or remove.';
  } else if (weather.temperature < 20) {
    items.push('Light jacket', 'Long-sleeve shirts', 'Jeans or pants', 'Comfortable walking shoes');
    tip = 'Pleasant weather for walking around. A light layer for evenings.';
  } else if (weather.temperature < 30) {
    items.push('T-shirts', 'Shorts or light pants', 'Sandals', 'Sunglasses', 'Sunscreen');
    tip = 'Warm and lovely! Stay hydrated and wear sun protection.';
  } else {
    items.push('Lightest clothes possible', 'Breathable fabrics', 'Hat for sun', 'Sunscreen SPF 50+', 'Water bottle');
    tip = 'It\'s hot! Avoid midday sun, drink plenty of water.';
  }

  // Condition-based additions
  if (weather.condition.toLowerCase().includes('rain')) {
    items.push('Umbrella', 'Waterproof jacket', 'Waterproof bag for electronics');
  }
  if (weather.condition.toLowerCase().includes('snow')) {
    items.push('Waterproof boots', 'Hand warmers');
  }

  // Humidity-based
  if (weather.humidity > 70) {
    items.push('Moisture-wicking fabrics', 'Extra change of clothes');
  }

  return { items, tip };
}

relay.listen(4002);
