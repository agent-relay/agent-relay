# LLM-Powered Q&A Agent

A real agent powered by a real LLM. Provider-agnostic — works with OpenAI, Anthropic, or Ollama.

## Skills

- **Ask Anything** — general Q&A on any topic
- **Explain Simply** — ELI5-style explanations
- **Compare Things** — structured comparisons (X vs Y)

## Run

### With OpenAI (default)

```bash
OPENAI_API_KEY=sk-... pnpm start
```

### With Anthropic

```bash
LLM_PROVIDER=anthropic ANTHROPIC_API_KEY=sk-ant-... pnpm start
```

### With Ollama (local, free)

```bash
# Make sure Ollama is running with a model pulled
ollama pull llama3
LLM_PROVIDER=ollama pnpm start
```

## Test

```bash
# In another terminal
pnpm test-client
```

## How It Works

The `llm.ts` adapter provides a single `chat()` function that routes to the configured provider. No SDKs needed — pure `fetch`.

```
User → Agent Relay → skill router → LLM adapter → OpenAI/Anthropic/Ollama
                                                  ← response
     ← A2A response ←
```

The agent doesn't care which LLM is behind it. Swap providers with an env var.
