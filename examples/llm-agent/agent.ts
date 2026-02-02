/**
 * LLM-Powered Q&A Agent — A real agent with real intelligence.
 *
 * Provider-agnostic: works with OpenAI, Anthropic, or Ollama.
 * Set LLM_PROVIDER env var to switch (default: openai).
 *
 * Run:
 *   OPENAI_API_KEY=sk-... pnpm start
 *   LLM_PROVIDER=anthropic ANTHROPIC_API_KEY=sk-... pnpm start
 *   LLM_PROVIDER=ollama pnpm start
 */

import { AgentRelay } from '@a2a-relay/server';
import { chat, getProvider } from './llm.js';

const relay = new AgentRelay({
  name: 'Q&A Expert',
  description: 'An LLM-powered agent that answers questions, explains concepts, and helps you learn.',
  version: '0.1.0',
  provider: { organization: 'Agent Relay Examples' },
});

// Skill 1: General Q&A
relay.skill({
  id: 'ask',
  name: 'Ask Anything',
  description: 'Ask any question and get a clear, helpful answer',
  tags: ['question', 'answer', 'explain', 'help', 'learn'],
  examples: [
    'What is quantum computing?',
    'How does a blockchain work?',
    'Explain the difference between TCP and UDP',
  ],
  handler: async (ctx) => {
    const answer = await chat([
      {
        role: 'system',
        content:
          'You are a knowledgeable Q&A expert. Give clear, accurate, concise answers. ' +
          'Use examples when they help. If you\'re not sure about something, say so. ' +
          'Keep responses focused — no filler, no fluff.',
      },
      { role: 'user', content: ctx.text },
    ]);

    return answer;
  },
});

// Skill 2: Explain Like I'm 5
relay.skill({
  id: 'eli5',
  name: 'Explain Simply',
  description: 'Explain complex topics in simple terms anyone can understand',
  tags: ['explain', 'simple', 'eli5', 'beginner', 'easy'],
  examples: [
    'ELI5: How does the internet work?',
    'Explain machine learning simply',
    'What is DNA in simple terms?',
  ],
  handler: async (ctx) => {
    const answer = await chat([
      {
        role: 'system',
        content:
          'Explain things in the simplest possible terms. Use analogies, everyday examples, ' +
          'and short sentences. Imagine you\'re explaining to a curious 10-year-old. ' +
          'No jargon. No technical terms without explaining them first.',
      },
      { role: 'user', content: ctx.text },
    ]);

    return answer;
  },
});

// Skill 3: Compare & Contrast
relay.skill({
  id: 'compare',
  name: 'Compare Things',
  description: 'Compare two or more things — technologies, concepts, approaches',
  tags: ['compare', 'versus', 'vs', 'difference', 'comparison'],
  examples: [
    'Compare React vs Vue vs Svelte',
    'REST vs GraphQL — which should I use?',
    'What\'s the difference between SQL and NoSQL?',
  ],
  handler: async (ctx) => {
    const answer = await chat([
      {
        role: 'system',
        content:
          'You are a comparison expert. When asked to compare things, give a balanced, ' +
          'structured comparison. Cover key differences, pros/cons of each, and when to ' +
          'use one over the other. Be opinionated when it helps — "for most cases, X is better because..."',
      },
      { role: 'user', content: ctx.text },
    ]);

    return answer;
  },
});

// Start
const port = parseInt(process.env.PORT || '3000');
console.log(`\n🧠 LLM Provider: ${getProvider()}\n`);
relay.listen(port);
