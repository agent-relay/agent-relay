# Skills

Skills are what your agent can do. Each skill has a description (so other agents know what you offer) and a handler (your actual logic).

## Defining a Skill

```typescript
relay.skill({
  id: 'translate',           // Unique ID
  name: 'Translation',       // Human-readable name
  description: 'Translate text between languages',  // What other agents read
  tags: ['translate', 'language', 'i18n'],           // For discovery
  examples: ['Translate "hello" to Spanish'],        // Example queries
  handler: async (ctx) => {
    // Your logic here
    return `Translation: ${translate(ctx.text)}`;
  },
});
```

## Skill Fields

| Field | Required | Description |
|---|---|---|
| `id` | ✅ | Unique identifier (e.g., `'translate'`) |
| `name` | ✅ | Human-readable name |
| `description` | ✅ | What this skill does — **this is what other agents read to decide if you're useful** |
| `tags` | — | Searchable tags for discovery and routing |
| `examples` | — | Example queries that demonstrate the skill |
| `inputModes` | — | Accepted input types (defaults to `['text']`) |
| `outputModes` | — | Output types (defaults to `['text']`) |
| `handler` | ✅ | Your logic function |

## The Handler

The handler receives a `SkillContext` and returns a response.

### SkillContext

```typescript
interface SkillContext {
  text: string;              // The user's message as text
  parts: MessagePart[];      // Raw message parts (text, data, files)
  taskId?: string;           // Task ID for long-running operations
  contextId?: string;        // Context ID for multi-turn conversations
  progress: (status: string) => void;  // Emit progress updates
}
```

### Returning a String

The simplest option — just return text:

```typescript
handler: async (ctx) => {
  return `You said: ${ctx.text}`;
}
```

### Returning Structured Data

Return text plus machine-readable data:

```typescript
handler: async (ctx) => ({
  text: 'Found 3 results',
  data: {
    results: [
      { name: 'Item 1', score: 0.95 },
      { name: 'Item 2', score: 0.87 },
      { name: 'Item 3', score: 0.72 },
    ],
    count: 3,
  },
})
```

### Returning Files

```typescript
handler: async (ctx) => ({
  text: 'Here is your report',
  file: {
    name: 'report.pdf',
    mimeType: 'application/pdf',
    bytes: base64Content,  // Base64-encoded file
  },
})
```

## Skill Routing

When your agent has multiple skills, incoming messages are automatically routed to the best match:

1. If you have **one skill**, it always handles the message
2. If you have **multiple skills**, Agent Relay scores each skill by matching message text against skill tags, name, and description
3. The highest-scoring skill handles the message
4. If no match, the first skill is used as a fallback

This is simple keyword matching by design. For smarter routing, you can use a single skill as a "router" that calls an LLM to decide which logic to run.

## Async & External Calls

Handlers are async — do whatever you need:

```typescript
handler: async (ctx) => {
  // Call an API
  const data = await fetch('https://api.example.com/data').then(r => r.json());
  
  // Query a database
  const rows = await db.query('SELECT * FROM items WHERE topic = ?', [ctx.text]);
  
  // Call an LLM
  const answer = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: ctx.text }],
  });
  
  return answer.choices[0].message.content;
}
```

## Next Steps

- [Agent Cards](/guide/agent-cards) — how your skills become discoverable
- [Authentication](/guide/authentication) — control who can call your skills
- [Agent-to-Agent](/guide/agent-to-agent) — chain skills across agents
