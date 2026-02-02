/**
 * Weather Agent — Knows about weather conditions.
 *
 * This agent runs independently. It could be hosted by anyone, anywhere.
 * Other agents discover it and ask for weather data.
 *
 * Port: 4001
 */

import { AgentRelay } from '@agent-relay/server';

// Simulated weather data (in production, this would call a real API)
const weatherData: Record<string, { temp: number; condition: string; humidity: number }> = {
  'new york':    { temp: 2, condition: 'Snowy', humidity: 80 },
  'london':      { temp: 8, condition: 'Rainy', humidity: 75 },
  'tokyo':       { temp: 12, condition: 'Cloudy', humidity: 60 },
  'sydney':      { temp: 28, condition: 'Sunny', humidity: 45 },
  'berlin':      { temp: 4, condition: 'Foggy', humidity: 85 },
  'dubai':       { temp: 24, condition: 'Sunny', humidity: 30 },
  'rio de janeiro': { temp: 32, condition: 'Sunny', humidity: 70 },
  'reykjavik':   { temp: -3, condition: 'Snowy', humidity: 90 },
};

const relay = new AgentRelay({
  name: 'Weather Agent',
  description: 'Provides current weather conditions for cities worldwide. Returns temperature, conditions, and humidity.',
  version: '0.1.0',
  provider: {
    organization: 'Weather Community',
  },
});

relay.skill({
  id: 'current-weather',
  name: 'Current Weather',
  description: 'Get current weather for a city. Returns temperature (°C), conditions, and humidity.',
  tags: ['weather', 'temperature', 'forecast', 'climate'],
  examples: [
    'What is the weather in Tokyo?',
    'Temperature in London',
    'Is it raining in Berlin?',
  ],
  handler: async (ctx) => {
    const text = ctx.text.toLowerCase();

    // Find matching city
    const city = Object.keys(weatherData).find((c) => text.includes(c));

    if (!city) {
      return {
        text: `I don't have weather data for that location. Available cities: ${Object.keys(weatherData).join(', ')}.`,
        data: { error: 'city_not_found', available: Object.keys(weatherData) },
      };
    }

    const weather = weatherData[city];
    const cityName = city.charAt(0).toUpperCase() + city.slice(1);

    return {
      text: `Weather in ${cityName}: ${weather.temp}°C, ${weather.condition}, ${weather.humidity}% humidity.`,
      data: {
        city: cityName,
        temperature: weather.temp,
        unit: 'celsius',
        condition: weather.condition,
        humidity: weather.humidity,
      },
    };
  },
});

relay.listen(4001);
