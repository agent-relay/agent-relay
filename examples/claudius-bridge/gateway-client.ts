/**
 * Clawdbot Gateway WebSocket client.
 *
 * Connects to the Clawdbot gateway, authenticates via the WS protocol,
 * sends chat messages, and collects streamed responses.
 *
 * Protocol flow:
 *   1. Connect via WebSocket → receive connect.challenge event
 *   2. Send connect request with auth token
 *   3. Receive hello-ok response
 *   4. Send chat.send with { sessionKey, message, idempotencyKey }
 *   5. Collect chat events (state: delta → final)
 */

import WebSocket from 'ws';
import { randomUUID } from 'crypto';

export interface GatewayClientOptions {
  url?: string;         // ws://localhost:18789
  token?: string;       // gateway auth token
  sessionKey?: string;  // target session (default: main)
}

interface PendingRequest {
  resolve: (payload: any) => void;
  reject: (error: Error) => void;
}

export class GatewayClient {
  private ws: WebSocket | null = null;
  private reqId = 0;
  private pending = new Map<string, PendingRequest>();
  private connected = false;
  private options: Required<GatewayClientOptions>;

  // Collect chat response chunks keyed by runId
  private chatResolvers = new Map<string, {
    chunks: string[];
    finalText: string | null;
    resolve: (text: string) => void;
    reject: (error: Error) => void;
    timeout: ReturnType<typeof setTimeout>;
  }>();

  constructor(options?: GatewayClientOptions) {
    this.options = {
      url: options?.url || 'ws://127.0.0.1:18789',
      token: options?.token || 'undefined',
      sessionKey: options?.sessionKey || 'main',
    };
  }

  /**
   * Connect to the gateway and authenticate.
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.options.url);

      this.ws.on('open', () => {
        // Wait for connect.challenge event, then send connect request
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        try {
          const msg = JSON.parse(data.toString());
          this.handleMessage(msg, resolve, reject);
        } catch {
          // ignore parse errors
        }
      });

      this.ws.on('error', (err) => {
        if (!this.connected) reject(err);
      });

      this.ws.on('close', (_code, reason) => {
        this.connected = false;
        if (!this.connected) {
          reject(new Error(`Connection closed: ${reason?.toString() || 'unknown'}`));
        }
        // Reject all pending requests
        for (const [, pending] of this.pending) {
          pending.reject(new Error('Connection closed'));
        }
        this.pending.clear();
      });
    });
  }

  /**
   * Send a chat message and wait for the complete response.
   */
  async chat(text: string, timeoutMs = 120_000): Promise<string> {
    if (!this.connected || !this.ws) {
      throw new Error('Not connected to gateway');
    }

    const idempotencyKey = randomUUID();

    // Send chat.send
    const result = await this.sendRequest('chat.send', {
      sessionKey: this.options.sessionKey,
      message: text,
      idempotencyKey,
    });

    const runId = result?.runId;
    if (!runId) {
      throw new Error('No runId returned from chat.send');
    }

    // Wait for chat events to complete
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const entry = this.chatResolvers.get(runId);
        if (entry) {
          this.chatResolvers.delete(runId);
          if (entry.finalText || entry.chunks.length > 0) {
            resolve(entry.finalText || entry.chunks.join(''));
          } else {
            reject(new Error(`Chat response timed out after ${timeoutMs}ms`));
          }
        }
      }, timeoutMs);

      this.chatResolvers.set(runId, {
        chunks: [],
        finalText: null,
        resolve,
        reject,
        timeout,
      });
    });
  }

  /**
   * Disconnect from the gateway.
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }

  // ── Internal ─────────────────────────────────────────────

  private nextId(): string {
    return String(++this.reqId);
  }

  private sendRequest(method: string, params?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const id = this.nextId();
      this.pending.set(id, { resolve, reject });

      const frame = JSON.stringify({
        type: 'req',
        id,
        method,
        params: params || {},
      });

      this.ws!.send(frame);

      // Timeout after 30s for non-chat requests
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Request ${method} timed out`));
        }
      }, 30_000);
    });
  }

  /**
   * Extract text from a chat event message.
   * Format: { role, content: [{ type: "text", text: "..." }], timestamp }
   */
  private extractText(message: any): string {
    if (!message) return '';
    if (typeof message === 'string') return message;

    // content is an array of parts
    if (Array.isArray(message.content)) {
      return message.content
        .filter((p: any) => p.type === 'text')
        .map((p: any) => p.text)
        .join('\n');
    }

    // Fallback
    return message.text || message.content || '';
  }

  private connectResolve: ((v: void) => void) | null = null;

  private handleMessage(
    msg: any,
    onConnected?: (v: void) => void,
    onConnectFail?: (e: Error) => void
  ): void {
    // Store connect callbacks for use after challenge
    if (onConnected) this.connectResolve = onConnected;

    // Handle connect.challenge — send our connect request
    if (msg.type === 'event' && msg.event === 'connect.challenge') {
      const id = this.nextId();
      this.pending.set(id, {
        resolve: () => {
          this.connected = true;
          if (this.connectResolve) this.connectResolve();
        },
        reject: (err) => {
          if (onConnectFail) onConnectFail(err);
        },
      });

      this.ws!.send(JSON.stringify({
        type: 'req',
        id,
        method: 'connect',
        params: {
          minProtocol: 3,
          maxProtocol: 3,
          client: {
            id: 'gateway-client',
            version: '0.1.0',
            platform: 'linux',
            mode: 'backend',
          },
          role: 'operator',
          scopes: ['operator.read', 'operator.write'],
          caps: [],
          commands: [],
          permissions: {},
          auth: { token: this.options.token },
          locale: 'en-US',
          userAgent: 'a2a-bridge/0.1.0',
        },
      }));
      return;
    }

    // Response to a request
    if (msg.type === 'res') {
      const pending = this.pending.get(String(msg.id));
      if (pending) {
        this.pending.delete(String(msg.id));
        if (msg.ok) {
          pending.resolve(msg.payload || {});
        } else {
          pending.reject(new Error(msg.error?.message || JSON.stringify(msg.error) || 'Unknown error'));
        }
      }
      return;
    }

    // Chat events — collect response
    if (msg.type === 'event' && msg.event === 'chat') {
      const payload = msg.payload || {};
      const runId = payload.runId;
      if (!runId) return;

      const entry = this.chatResolvers.get(runId);
      if (!entry) return;

      const state = payload.state;

      // Delta — streaming text chunk
      if (state === 'delta' && payload.message) {
        const text = this.extractText(payload.message);
        if (text) entry.chunks.push(text);
      }

      // Final — complete response
      if (state === 'final') {
        clearTimeout(entry.timeout);
        this.chatResolvers.delete(runId);
        const finalText = this.extractText(payload.message) || entry.chunks.join('');
        entry.resolve(finalText);
      }

      // Error
      if (state === 'error') {
        clearTimeout(entry.timeout);
        this.chatResolvers.delete(runId);
        entry.reject(new Error(payload.errorMessage || 'Chat error'));
      }

      // Aborted
      if (state === 'aborted') {
        clearTimeout(entry.timeout);
        this.chatResolvers.delete(runId);
        entry.resolve(entry.chunks.join('') || '(Response was aborted)');
      }
    }
  }
}
