# LLM-Powered Agent

A real agent that uses an LLM to generate responses — not hardcoded data.

## The Agent

```typescript
import { AgentRelay } from '@a2a-relay/server';
import OpenAI from 'openai';

const openai = new OpenAI(); // Uses OPENAI_API_KEY env var
const relay = new AgentRelay({
  name: 'Code Reviewer',
  description: 'Reviews code snippets and suggests improvements',
  version: '0.1.0',
});

relay.skill({
  id: 'review',
  name: 'Code Review',
  description: 'Paste code and get a review with suggestions for improvement',
  tags: ['code', 'review', 'programming', 'quality'],
  examples: [
    'Review this function: function add(a, b) { return a + b }',
    'What can I improve in this code?',
  ],
  handler: async (ctx) => {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a senior code reviewer. Review the code, identify issues, and suggest improvements. Be concise and constructive.',
        },
        { role: 'user', content: ctx.text },
      ],
    });

    return completion.choices[0].message.content || 'No review generated.';
  },
});

relay.skill({
  id: 'explain',
  name: 'Code Explainer',
  description: 'Explain what a piece of code does in plain English',
  tags: ['code', 'explain', 'learn', 'understand'],
  handler: async (ctx) => {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Explain the given code in plain English. Be clear and concise. Assume the reader is a beginner.',
        },
        { role: 'user', content: ctx.text },
      ],
    });

    return completion.choices[0].message.content || 'No explanation generated.';
  },
});

relay.listen(3000);
```

## Use It

```typescript
import { RelayClient } from '@a2a-relay/client';

const client = new RelayClient();
const reviewer = await client.discover('http://localhost:3000');

// Get a code review
const review = await reviewer.send(`
  function fetchUsers() {
    let users = [];
    fetch('/api/users')
      .then(r => r.json())
      .then(data => { users = data; });
    return users;
  }
`);
console.log(review.text);
// → Points out the async issue, suggests async/await, etc.

// Get an explanation
const explanation = await reviewer.send(`
  explain: const result = arr.reduce((acc, val) => ({ ...acc, [val.id]: val }), {});
`);
console.log(explanation.text);
```

## Run It

```bash
export OPENAI_API_KEY=sk-...
npx tsx agent.ts
```

## Using Other LLM Providers

### Anthropic (Claude)

```typescript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

handler: async (ctx) => {
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content: ctx.text }],
  });
  return message.content[0].type === 'text' ? message.content[0].text : '';
}
```

### Ollama (Local)

```typescript
handler: async (ctx) => {
  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: 'llama3', prompt: ctx.text }),
  });
  const data = await response.json();
  return data.response;
}
```

## The Point

Agent Relay doesn't care what's inside your handler. Call an LLM, query a database, run a calculation, scrape a website — it's your logic. Agent Relay handles the protocol, discovery, and communication. You handle the intelligence.
