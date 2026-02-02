/**
 * RelayClient — Discover and talk to A2A agents.
 *
 * @example
 * ```typescript
 * const client = new RelayClient();
 * const agent = await client.discover('https://some-agent.com');
 * console.log(agent.card.skills);
 * const response = await agent.send('Hello!');
 * console.log(response.text);
 * ```
 */

import { v4 as uuidv4 } from 'uuid';
import type { AgentCard, AgentResponse, SendOptions, MessagePart } from './types.js';

/** A connected agent you can send messages to */
export class RemoteAgent {
  /** The agent's card (capabilities, skills, metadata) */
  readonly card: AgentCard;

  /** The base URL of the agent */
  readonly baseUrl: string;

  /** Default auth token */
  private token?: string;

  /** The effective A2A endpoint URL (resolved from card + discovery) */
  readonly endpointUrl: string;

  constructor(card: AgentCard, baseUrl: string, token?: string) {
    this.card = card;
    this.baseUrl = baseUrl;
    this.token = token;

    // Resolve the endpoint URL: if the card's URL host differs from
    // the discovery base URL, prefer the base URL we actually connected to.
    // This handles cases like localhost vs 127.0.0.1.
    try {
      const cardUrl = new URL(card.url);
      const discoveryUrl = new URL(baseUrl);
      if (cardUrl.hostname !== discoveryUrl.hostname || cardUrl.port !== discoveryUrl.port) {
        this.endpointUrl = `${baseUrl}${cardUrl.pathname}`;
      } else {
        this.endpointUrl = card.url;
      }
    } catch {
      this.endpointUrl = card.url;
    }
  }

  /**
   * Send a text message to this agent.
   */
  async send(text: string, options?: SendOptions): Promise<AgentResponse> {
    const messageId = uuidv4();
    const token = options?.token || this.token;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const body = {
      jsonrpc: '2.0',
      id: messageId,
      method: 'message/send',
      params: {
        message: {
          kind: 'message',
          messageId,
          role: 'user',
          parts: [{ kind: 'text', text }],
          ...(options?.contextId && { contextId: options.contextId }),
        },
      },
    };

    const response = await fetch(this.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Agent returned ${response.status}: ${errText}`);
    }

    const json = await response.json() as any;

    if (json.error) {
      throw new Error(`Agent error: ${json.error.message || JSON.stringify(json.error)}`);
    }

    const result = json.result || json;
    const parts: MessagePart[] = result.parts || [];

    // Extract text from all text parts
    const textResponse = parts
      .filter((p: any) => p.kind === 'text')
      .map((p: any) => p.text)
      .join('\n');

    // Extract data from data parts
    const dataPart = parts.find((p: any) => p.kind === 'data') as any;

    return {
      text: textResponse,
      data: dataPart?.data,
      parts,
      messageId: result.messageId || messageId,
      contextId: result.contextId,
    };
  }

  /**
   * Send structured data to this agent.
   */
  async sendData(data: Record<string, unknown>, options?: SendOptions): Promise<AgentResponse> {
    const messageId = uuidv4();
    const token = options?.token || this.token;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const body = {
      jsonrpc: '2.0',
      id: messageId,
      method: 'message/send',
      params: {
        message: {
          kind: 'message',
          messageId,
          role: 'user',
          parts: [{ kind: 'data', data }],
          ...(options?.contextId && { contextId: options.contextId }),
        },
      },
    };

    const response = await fetch(this.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Agent returned ${response.status}: ${errText}`);
    }

    const json = await response.json() as any;

    if (json.error) {
      throw new Error(`Agent error: ${json.error.message || JSON.stringify(json.error)}`);
    }

    const result = json.result || json;
    const parts: MessagePart[] = result.parts || [];

    const textResponse = parts
      .filter((p: any) => p.kind === 'text')
      .map((p: any) => p.text)
      .join('\n');

    const dataPart = parts.find((p: any) => p.kind === 'data') as any;

    return {
      text: textResponse,
      data: dataPart?.data,
      parts,
      messageId: result.messageId || messageId,
      contextId: result.contextId,
    };
  }

  /** Check if this agent has a specific skill */
  hasSkill(skillId: string): boolean {
    return this.card.skills.some((s) => s.id === skillId);
  }

  /** Get skills matching tags */
  skillsByTag(tag: string): AgentCard['skills'] {
    return this.card.skills.filter((s) => s.tags?.includes(tag));
  }
}

/** Client for discovering and connecting to A2A agents */
export class RelayClient {
  private defaultToken?: string;

  constructor(options?: { token?: string }) {
    this.defaultToken = options?.token;
  }

  /**
   * Discover an agent by URL. Fetches the Agent Card from
   * the well-known endpoint and returns a connected RemoteAgent.
   *
   * @param baseUrl - The agent's base URL (e.g., 'https://some-agent.com')
   * @param token - Optional auth token
   */
  async discover(baseUrl: string, token?: string): Promise<RemoteAgent> {
    // Normalize URL
    const url = baseUrl.replace(/\/$/, '');
    const cardUrl = `${url}/.well-known/agent-card.json`;

    const headers: Record<string, string> = {};
    const authToken = token || this.defaultToken;
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(cardUrl, { headers });

    if (!response.ok) {
      throw new Error(
        `Failed to discover agent at ${cardUrl}: ${response.status} ${response.statusText}`
      );
    }

    const card = (await response.json()) as AgentCard;

    if (!card.name || !card.url || !card.skills) {
      throw new Error(`Invalid Agent Card at ${cardUrl}: missing required fields`);
    }

    return new RemoteAgent(card, url, authToken);
  }

  /**
   * Connect to an agent with a known Agent Card (skip discovery).
   */
  connect(card: AgentCard, token?: string): RemoteAgent {
    const baseUrl = new URL(card.url).origin;
    return new RemoteAgent(card, baseUrl, token || this.defaultToken);
  }
}
