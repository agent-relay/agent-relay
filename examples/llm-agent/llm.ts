/**
 * Provider-agnostic LLM adapter.
 *
 * Supports OpenAI, Anthropic, and Ollama out of the box.
 * Set LLM_PROVIDER env var to switch between them.
 *
 * Each provider expects its own env var for config:
 *   - openai:    OPENAI_API_KEY
 *   - anthropic: ANTHROPIC_API_KEY
 *   - ollama:    OLLAMA_URL (default: http://localhost:11434)
 *
 * No SDKs required — uses raw fetch for zero dependencies.
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export type LLMProvider = 'openai' | 'anthropic' | 'ollama';

const DEFAULTS: Record<LLMProvider, { model: string }> = {
  openai: { model: 'gpt-4o-mini' },
  anthropic: { model: 'claude-sonnet-4-20250514' },
  ollama: { model: 'llama3' },
};

/**
 * Send a chat completion request to the configured LLM provider.
 * Returns the assistant's response text.
 */
export async function chat(
  messages: LLMMessage[],
  options?: LLMOptions
): Promise<string> {
  const provider = (process.env.LLM_PROVIDER || 'openai') as LLMProvider;

  switch (provider) {
    case 'openai':
      return chatOpenAI(messages, options);
    case 'anthropic':
      return chatAnthropic(messages, options);
    case 'ollama':
      return chatOllama(messages, options);
    default:
      throw new Error(`Unknown LLM_PROVIDER: ${provider}. Use openai, anthropic, or ollama.`);
  }
}

/**
 * Get the active provider name (for logging).
 */
export function getProvider(): string {
  return process.env.LLM_PROVIDER || 'openai';
}

// ── OpenAI ──────────────────────────────────────────────────

async function chatOpenAI(messages: LLMMessage[], options?: LLMOptions): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is required for OpenAI provider');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: options?.model || DEFAULTS.openai.model,
      messages,
      max_tokens: options?.maxTokens || 1024,
      temperature: options?.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${err}`);
  }

  const data = (await response.json()) as any;
  return data.choices[0].message.content;
}

// ── Anthropic ───────────────────────────────────────────────

async function chatAnthropic(messages: LLMMessage[], options?: LLMOptions): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is required for Anthropic provider');

  // Anthropic uses a separate system param
  const systemMsg = messages.find((m) => m.role === 'system');
  const chatMessages = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role, content: m.content }));

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: options?.model || DEFAULTS.anthropic.model,
      max_tokens: options?.maxTokens || 1024,
      ...(systemMsg && { system: systemMsg.content }),
      messages: chatMessages,
      temperature: options?.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Anthropic API error ${response.status}: ${err}`);
  }

  const data = (await response.json()) as any;
  return data.content[0].text;
}

// ── Ollama ──────────────────────────────────────────────────

async function chatOllama(messages: LLMMessage[], options?: LLMOptions): Promise<string> {
  const baseUrl = process.env.OLLAMA_URL || 'http://localhost:11434';

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: options?.model || DEFAULTS.ollama.model,
      messages,
      stream: false,
      options: {
        temperature: options?.temperature ?? 0.7,
        num_predict: options?.maxTokens || 1024,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Ollama API error ${response.status}: ${err}`);
  }

  const data = (await response.json()) as any;
  return data.message.content;
}
