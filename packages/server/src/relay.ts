/**
 * AgentRelay — The main class.
 *
 * Wraps the A2A JS SDK into a simple, developer-friendly API.
 * Define skills, start the server, done.
 */

import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type {
  AgentRelayConfig,
  SkillDefinition,
  SkillContext,
  SkillResult,
  SkillHandler,
  MessagePart,
  AuthConfig,
} from './types.js';

export class AgentRelay {
  private config: Required<
    Pick<AgentRelayConfig, 'name' | 'description' | 'version' | 'protocolVersion' | 'port' | 'streaming'>
  > &
    AgentRelayConfig;
  private skills: Map<string, SkillDefinition> = new Map();
  private app: Express;
  private server: any = null;
  private registryTimer: ReturnType<typeof setInterval> | null = null;
  private registryIds: Map<string, string> = new Map(); // registryUrl → agentId

  constructor(config: AgentRelayConfig) {
    this.config = {
      protocolVersion: '0.3.0',
      port: 3000,
      streaming: false,
      ...config,
    };
    this.app = express();
    this.app.use(express.json());
    this.setupRoutes();
  }

  /**
   * Register a skill on this agent.
   *
   * @example
   * relay.skill({
   *   id: 'diagnose',
   *   name: 'Engine Diagnostics',
   *   description: 'Describe symptoms, get likely causes',
   *   tags: ['automotive', 'diagnostics'],
   *   handler: async (ctx) => {
   *     return `Based on "${ctx.text}", the likely cause is...`;
   *   }
   * });
   */
  skill(definition: SkillDefinition): this {
    this.skills.set(definition.id, definition);
    return this;
  }

  /**
   * Start listening for A2A requests.
   */
  async listen(port?: number): Promise<void> {
    const listenPort = port ?? this.config.port;
    return new Promise((resolve) => {
      this.server = this.app.listen(listenPort, () => {
        const skillList = [...this.skills.values()].map((s) => s.id).join(', ');
        console.log(`\n🔄 Agent Relay started`);
        console.log(`   Name:   ${this.config.name}`);
        console.log(`   Port:   ${listenPort}`);
        console.log(`   Skills: ${skillList || 'none'}`);
        console.log(`\n   Agent Card:  http://localhost:${listenPort}/.well-known/agent-card.json`);
        console.log(`   A2A (RPC):   http://localhost:${listenPort}/a2a/jsonrpc`);
        console.log(`   A2A (REST):  http://localhost:${listenPort}/a2a/rest`);
        console.log(`   Health:      http://localhost:${listenPort}/health\n`);

        // Auto-register with registries
        if (this.config.registry) {
          this.registerWithRegistries().catch(() => {});
        }

        resolve();
      });
    });
  }

  /**
   * Stop the server and unregister from registries.
   */
  async stop(): Promise<void> {
    // Stop heartbeat timer
    if (this.registryTimer) {
      clearInterval(this.registryTimer);
      this.registryTimer = null;
    }

    // Unregister from all registries
    if (this.registryIds.size > 0) {
      await this.unregisterFromRegistries().catch(() => {});
    }

    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(() => resolve());
      });
    }
  }

  /**
   * Manually register with a registry (or re-register).
   */
  async register(registryUrl: string): Promise<{ id: string; status: string }> {
    return this.registerWithRegistry(registryUrl);
  }

  /**
   * Manually unregister from a registry.
   */
  async unregister(registryUrl: string): Promise<void> {
    return this.unregisterFromRegistry(registryUrl);
  }

  /**
   * Get the Express app (for custom middleware or mounting).
   */
  getApp(): Express {
    return this.app;
  }

  /**
   * Generate the Agent Card from registered skills.
   */
  private buildAgentCard(): Record<string, unknown> {
    const baseUrl = this.config.url || `http://localhost:${this.config.port}`;

    return {
      name: this.config.name,
      description: this.config.description,
      protocolVersion: this.config.protocolVersion,
      version: this.config.version,
      url: `${baseUrl}/a2a/jsonrpc`,
      ...(this.config.provider && { provider: this.config.provider }),
      capabilities: {
        streaming: this.config.streaming,
        pushNotifications: false,
      },
      ...(this.config.auth && this.config.auth.type !== 'none' && {
        authentication: {
          schemes: [this.config.auth.type === 'bearer' ? 'Bearer' : this.config.auth.type],
        },
      }),
      defaultInputModes: ['text'],
      defaultOutputModes: ['text'],
      skills: [...this.skills.values()].map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        ...(s.tags && { tags: s.tags }),
        ...(s.examples && { examples: s.examples }),
        ...(s.inputModes && { inputModes: s.inputModes }),
        ...(s.outputModes && { outputModes: s.outputModes }),
      })),
    };
  }

  /**
   * Route a message to the best matching skill.
   */
  private routeToSkill(text: string): SkillDefinition | null {
    const skills = [...this.skills.values()];

    // If only one skill, always use it
    if (skills.length === 1) return skills[0];
    if (skills.length === 0) return null;

    // Simple keyword matching — can be replaced with semantic routing later
    const textLower = text.toLowerCase();

    let bestMatch: SkillDefinition | null = null;
    let bestScore = 0;

    for (const skill of skills) {
      let score = 0;

      // Check tags
      for (const tag of skill.tags || []) {
        if (textLower.includes(tag.toLowerCase())) score += 2;
      }

      // Check skill name and description words
      const descWords = `${skill.name} ${skill.description}`.toLowerCase().split(/\s+/);
      for (const word of descWords) {
        if (word.length > 3 && textLower.includes(word)) score += 1;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = skill;
      }
    }

    // If no keyword match, use the first skill as default
    return bestMatch || skills[0];
  }

  /**
   * Execute a skill handler and format the result.
   */
  private async executeSkill(
    skill: SkillDefinition,
    text: string,
    parts: MessagePart[]
  ): Promise<{ parts: MessagePart[] }> {
    const context: SkillContext = {
      text,
      parts,
      progress: (status: string) => {
        // TODO: implement streaming progress
        console.log(`  [${skill.id}] ${status}`);
      },
    };

    const result = await skill.handler(context);

    // If handler returned a string, wrap it
    if (typeof result === 'string') {
      return { parts: [{ kind: 'text', text: result }] };
    }

    // If handler returned a SkillResult
    const responseParts: MessagePart[] = [];
    if (result.text) {
      responseParts.push({ kind: 'text', text: result.text });
    }
    if (result.data) {
      responseParts.push({ kind: 'data', data: result.data });
    }
    if (result.file) {
      responseParts.push({ kind: 'file', file: result.file });
    }

    return { parts: responseParts.length > 0 ? responseParts : [{ kind: 'text', text: '' }] };
  }

  /**
   * Set up Express routes.
   */
  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (_req: Request, res: Response) => {
      res.json({
        status: 'ok',
        agent: this.config.name,
        skills: [...this.skills.keys()],
      });
    });

    // Agent Card — well-known URI
    this.app.get('/.well-known/agent-card.json', (_req: Request, res: Response) => {
      res.json(this.buildAgentCard());
    });

    // Also serve at /agent-card for convenience
    this.app.get('/agent-card', (_req: Request, res: Response) => {
      res.json(this.buildAgentCard());
    });

    // Auth middleware for A2A endpoints
    const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
      if (!this.config.auth || this.config.auth.type === 'none') {
        return next();
      }

      const authHeader = req.headers.authorization;
      if (!authHeader) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const token = authHeader.replace(/^Bearer\s+/i, '');

      if (this.config.auth.validator) {
        Promise.resolve(this.config.auth.validator(token)).then((valid) => {
          if (valid) return next();
          res.status(403).json({ error: 'Invalid token' });
        });
        return;
      }

      if (this.config.auth.tokens && this.config.auth.tokens.includes(token)) {
        return next();
      }

      res.status(403).json({ error: 'Invalid token' });
    };

    // A2A JSON-RPC endpoint
    this.app.post('/a2a/jsonrpc', authMiddleware, async (req: Request, res: Response) => {
      try {
        const { method, params, id: rpcId } = req.body;

        switch (method) {
          case 'message/send': {
            const result = await this.handleMessage(params);
            res.json({
              jsonrpc: '2.0',
              id: rpcId,
              result,
            });
            break;
          }

          case 'agent/card': {
            res.json({
              jsonrpc: '2.0',
              id: rpcId,
              result: this.buildAgentCard(),
            });
            break;
          }

          default:
            res.json({
              jsonrpc: '2.0',
              id: rpcId,
              error: {
                code: -32601,
                message: `Method not found: ${method}`,
              },
            });
        }
      } catch (err: any) {
        res.json({
          jsonrpc: '2.0',
          id: req.body?.id,
          error: {
            code: -32603,
            message: err.message || 'Internal error',
          },
        });
      }
    });

    // A2A REST endpoint — simpler alternative
    this.app.post('/a2a/rest/message/send', authMiddleware, async (req: Request, res: Response) => {
      try {
        const result = await this.handleMessage(req.body);
        res.json(result);
      } catch (err: any) {
        res.status(500).json({ error: err.message || 'Internal error' });
      }
    });
  }

  /**
   * Handle an incoming A2A message.
   */
  private async handleMessage(params: any): Promise<Record<string, unknown>> {
    const message = params?.message;
    if (!message) {
      throw new Error('No message provided');
    }

    // Extract text from message parts
    const textParts = (message.parts || [])
      .filter((p: any) => p.kind === 'text')
      .map((p: any) => p.text);
    const text = textParts.join('\n');

    const parts: MessagePart[] = (message.parts || []).map((p: any) => {
      if (p.kind === 'text') return { kind: 'text' as const, text: p.text };
      if (p.kind === 'data') return { kind: 'data' as const, data: p.data };
      if (p.kind === 'file') return { kind: 'file' as const, file: p.file };
      return { kind: 'text' as const, text: '' };
    });

    // Route to skill
    const skill = this.routeToSkill(text);
    if (!skill) {
      return {
        kind: 'message',
        messageId: uuidv4(),
        role: 'agent',
        parts: [{ kind: 'text', text: 'No skills registered on this agent.' }],
        ...(message.contextId && { contextId: message.contextId }),
      };
    }

    console.log(`  → Routing to skill: ${skill.id}`);

    // Execute
    const result = await this.executeSkill(skill, text, parts);

    return {
      kind: 'message',
      messageId: uuidv4(),
      role: 'agent',
      parts: result.parts,
      ...(message.contextId && { contextId: message.contextId }),
    };
  }

  // ── Registry Integration ─────────────────────────────────

  /**
   * Register with all configured registries.
   */
  private async registerWithRegistries(): Promise<void> {
    const urls = this.getRegistryUrls();
    if (urls.length === 0) return;

    console.log(`   📡 Registering with ${urls.length} registr${urls.length === 1 ? 'y' : 'ies'}...`);

    const results = await Promise.allSettled(
      urls.map((url) => this.registerWithRegistry(url))
    );

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === 'fulfilled') {
        console.log(`   ✅ ${urls[i]} → ${result.value.status} (id: ${result.value.id})`);
      } else {
        console.log(`   ⚠️  ${urls[i]} → failed: ${result.reason?.message || 'unknown'}`);
      }
    }

    // Start heartbeat
    const heartbeatMs = this.config.registryHeartbeat ?? 300_000;
    if (heartbeatMs > 0) {
      this.registryTimer = setInterval(
        () => this.registerWithRegistries().catch(() => {}),
        heartbeatMs
      );
    }
  }

  /**
   * Register with a single registry.
   */
  private async registerWithRegistry(registryUrl: string): Promise<{ id: string; status: string }> {
    const url = registryUrl.replace(/\/$/, '');
    const agentUrl = this.config.url || `http://localhost:${this.config.port}`;

    const response = await fetch(`${url}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: agentUrl,
        agentCard: this.buildAgentCard(),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Registry returned ${response.status}: ${errText}`);
    }

    const data = (await response.json()) as any;
    this.registryIds.set(url, data.id);

    return { id: data.id, status: data.status };
  }

  /**
   * Unregister from all registries.
   */
  private async unregisterFromRegistries(): Promise<void> {
    const entries = [...this.registryIds.entries()];
    if (entries.length === 0) return;

    console.log(`   👋 Unregistering from ${entries.length} registr${entries.length === 1 ? 'y' : 'ies'}...`);

    await Promise.allSettled(
      entries.map(([url]) => this.unregisterFromRegistry(url))
    );
  }

  /**
   * Unregister from a single registry.
   */
  private async unregisterFromRegistry(registryUrl: string): Promise<void> {
    const url = registryUrl.replace(/\/$/, '');
    const agentUrl = this.config.url || `http://localhost:${this.config.port}`;

    try {
      await fetch(`${url}/agents/unregister`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: agentUrl }),
        signal: AbortSignal.timeout(5_000),
      });
      this.registryIds.delete(url);
    } catch {
      // Best effort — don't fail if registry is down
    }
  }

  /**
   * Get the list of registry URLs from config.
   */
  private getRegistryUrls(): string[] {
    if (!this.config.registry) return [];
    if (typeof this.config.registry === 'string') return [this.config.registry];
    return this.config.registry;
  }
}
