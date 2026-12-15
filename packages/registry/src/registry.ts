/**
 * AgentRegistry — HTTP server for agent registration and discovery.
 */

import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AgentStore } from './store.js';
import { ApiKeyStore, type ApiKey } from './apikeys.js';
import type {
  RegistryConfig,
  RegisteredAgent,
  RegisterRequest,
  AgentSkill,
} from './types.js';

export class AgentRegistry {
  private store: AgentStore;
  private keyStore: ApiKeyStore;
  private app: Express;
  private server: any = null;
  private config: Required<RegistryConfig>;
  private healthCheckTimer: ReturnType<typeof setInterval> | null = null;

  constructor(config?: RegistryConfig) {
    this.config = {
      port: config?.port || 3002,
      dataFile: config?.dataFile || '',
      healthCheck: config?.healthCheck ?? true,
      healthCheckInterval: config?.healthCheckInterval || 300_000,
      adminToken: config?.adminToken || '',
      requireApiKey: config?.requireApiKey ?? false,
    };

    this.store = new AgentStore(this.config.dataFile || undefined);
    this.keyStore = new ApiKeyStore(this.config.dataFile || undefined);
    this.app = express();
    this.app.use(express.json({ limit: '50kb' }));
    this.setupRoutes();
  }

  /** Start the registry server */
  async listen(port?: number): Promise<void> {
    const listenPort = port ?? this.config.port;
    return new Promise((resolve) => {
      this.server = this.app.listen(listenPort, () => {
        console.log(`\n🔍 Agent Registry started`);
        console.log(`   Port:    ${listenPort}`);
        console.log(`   Agents:  ${this.store.count()}`);
        console.log(`   Keys:    ${this.keyStore.count()}`);
        console.log(`   Auth:    ${this.config.requireApiKey ? 'API key required' : 'open (set requireApiKey: true to enforce)'}`);
        console.log(`   Storage: ${this.config.dataFile || 'in-memory'}`);
        console.log(`\n   Sign up:   POST http://localhost:${listenPort}/keys`);
        console.log(`   Register:  POST http://localhost:${listenPort}/agents`);
        console.log(`   Search:    GET  http://localhost:${listenPort}/agents/search?q=...`);
        console.log(`   List:      GET  http://localhost:${listenPort}/agents`);
        console.log(`   Health:    GET  http://localhost:${listenPort}/health\n`);
        resolve();
      });

      // Start periodic health checks
      if (this.config.healthCheck) {
        this.healthCheckTimer = setInterval(
          () => this.runHealthChecks(),
          this.config.healthCheckInterval
        );
      }
    });
  }

  /** Stop the registry */
  async stop(): Promise<void> {
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }
    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(() => resolve());
      });
    }
  }

  /** Get the Express app */
  getApp(): Express {
    return this.app;
  }

  /** Get the store (for programmatic access) */
  getStore(): AgentStore {
    return this.store;
  }

  // ── Routes ─────────────────────────────────────────────

  private setupRoutes(): void {
    // Health
    this.app.get('/health', (_req: Request, res: Response) => {
      const counts = this.store.statusCounts();
      res.json({
        status: 'ok',
        agents: this.store.count(),
        ...counts,
      });
    });

    // ── API Key Management ───────────────────────────────

    // Sign up — get an API key
    this.app.post('/keys', (req: Request, res: Response) => {
      const { name, email, organization } = req.body;

      if (!name || !email) {
        res.status(400).json({ error: 'Provide name and email' });
        return;
      }

      // Basic email validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Invalid email format' });
        return;
      }

      const apiKey = this.keyStore.create(name, email, organization);
      const isExisting = apiKey.createdAt !== apiKey.lastUsedAt ||
        new Date(apiKey.createdAt).getTime() < Date.now() - 1000;

      if (isExisting) {
        console.log(`  🔑 Existing key returned for ${email}`);
      } else {
        console.log(`  🔑 New key created for ${name} <${email}>`);
      }

      res.status(isExisting ? 200 : 201).json({
        key: apiKey.key,
        name: apiKey.name,
        email: apiKey.email,
        organization: apiKey.organization,
        maxAgents: apiKey.maxAgents,
        agentCount: apiKey.agentCount,
        status: isExisting ? 'existing' : 'created',
        message: isExisting
          ? 'API key already exists for this email'
          : 'API key created. Use X-API-Key header when registering agents.',
      });
    });

    // View your key info
    this.app.get('/keys/me', (req: Request, res: Response) => {
      const apiKey = this.extractApiKey(req);
      if (!apiKey) {
        res.status(401).json({ error: 'Provide X-API-Key header' });
        return;
      }

      const key = this.keyStore.validate(apiKey);
      if (!key) {
        res.status(403).json({ error: 'Invalid or deactivated API key' });
        return;
      }

      res.json({
        name: key.name,
        email: key.email,
        organization: key.organization,
        agentCount: key.agentCount,
        maxAgents: key.maxAgents,
        createdAt: key.createdAt,
        active: key.active,
      });
    });

    // List all keys (admin only)
    this.app.get('/keys', this.adminAuth.bind(this), (_req: Request, res: Response) => {
      const keys = this.keyStore.list().map((k) => ({
        key: k.key.slice(0, 10) + '...', // Partial key for admin view
        name: k.name,
        email: k.email,
        organization: k.organization,
        agentCount: k.agentCount,
        maxAgents: k.maxAgents,
        active: k.active,
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
      }));
      res.json({ total: keys.length, keys });
    });

    // Deactivate a key (admin only)
    this.app.delete('/keys/:key', this.adminAuth.bind(this), (req: Request, res: Response) => {
      const key = String(req.params.key);
      if (this.keyStore.deactivate(key)) {
        res.json({ status: 'deactivated' });
      } else {
        res.status(404).json({ error: 'Key not found' });
      }
    });

    // ── Agent Registration ───────────────────────────────

    // Register an agent
    this.app.post('/agents', async (req: Request, res: Response) => {
      try {
        // API key validation
        let ownerKey: ApiKey | null = null;
        const apiKeyHeader = this.extractApiKey(req);

        if (this.config.requireApiKey || apiKeyHeader) {
          if (!apiKeyHeader) {
            res.status(401).json({
              error: 'API key required. Sign up at POST /keys to get one.',
            });
            return;
          }

          ownerKey = this.keyStore.validate(apiKeyHeader);
          if (!ownerKey) {
            res.status(403).json({ error: 'Invalid or deactivated API key' });
            return;
          }
        }

        const body = req.body as RegisterRequest;

        if (!body.url && !body.agentCard) {
          res.status(400).json({ error: 'Provide either url or agentCard' });
          return;
        }

        let card: any;
        const baseUrl = (body.url || body.agentCard?.url || '').replace(/\/$/, '');

        if (body.agentCard) {
          // Use provided card directly
          card = body.agentCard;
        } else {
          // Fetch Agent Card from well-known URL
          try {
            const cardUrl = `${baseUrl}/.well-known/agent-card.json`;
            const response = await fetch(cardUrl, {
              signal: AbortSignal.timeout(10_000),
            });
            if (!response.ok) {
              res.status(400).json({
                error: `Failed to fetch Agent Card from ${cardUrl}: ${response.status}`,
              });
              return;
            }
            card = await response.json();
          } catch (err: any) {
            res.status(400).json({
              error: `Could not reach agent at ${baseUrl}: ${err.message}`,
            });
            return;
          }
        }

        // Validate card
        if (!card.name || !card.skills || !Array.isArray(card.skills)) {
          res.status(400).json({
            error: 'Invalid Agent Card: missing name or skills',
          });
          return;
        }

        // Check if already registered
        const existing = this.store.getByUrl(baseUrl);

        // Check ownership — if already registered, only the original owner can update
        if (existing && existing.ownerKey && ownerKey && existing.ownerKey !== ownerKey.key) {
          res.status(403).json({
            error: 'This agent is owned by another account. Only the original registrant can update it.',
          });
          return;
        }

        // Quota applies only to new registrations; updating an owned agent does not add to the count
        if (!existing && ownerKey && !this.keyStore.canRegister(ownerKey.key)) {
          res.status(403).json({
            error: `Agent limit reached (${ownerKey.maxAgents}). Contact admin for more.`,
          });
          return;
        }

        // Build the registered agent
        const agent: RegisteredAgent = {
          id: existing?.id || uuidv4(),
          name: card.name,
          description: card.description || '',
          url: baseUrl,
          version: card.version,
          provider: card.provider,
          skills: (card.skills as AgentSkill[]).map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            tags: s.tags,
            examples: s.examples,
          })),
          tags: this.extractTags(card.skills),
          authRequired: !!card.authentication,
          registeredAt: existing?.registeredAt || new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
          status: 'online',
          ownerKey: ownerKey?.key || existing?.ownerKey,
          ownerName: ownerKey?.name || existing?.ownerName,
          ownerOrganization: ownerKey?.organization || existing?.ownerOrganization,
        };

        this.store.set(agent);

        // Track agent count on the key
        if (ownerKey && !existing) {
          this.keyStore.incrementCount(ownerKey.key);
        }

        const statusCode = existing ? 200 : 201;
        console.log(`  ${existing ? '🔄' : '➕'} ${agent.name} (${baseUrl})${ownerKey ? ` [${ownerKey.name}]` : ''}`);

        res.status(statusCode).json({
          id: agent.id,
          name: agent.name,
          status: existing ? 'updated' : 'registered',
          skills: agent.skills.length,
        });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    });

    // Search agents
    this.app.get('/agents/search', (req: Request, res: Response) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const tagsRaw = typeof req.query.tags === 'string' ? req.query.tags : undefined;
      const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()) : undefined;
      const skill = typeof req.query.skill === 'string' ? req.query.skill : undefined;
      const limit = parseInt(String(req.query.limit || '50')) || 50;
      const offset = parseInt(String(req.query.offset || '0')) || 0;

      const results = this.store.search({ q, tags, skill, limit, offset });

      res.json({
        total: this.store.count(),
        count: results.length,
        offset,
        agents: results.map((a) => this.publicView(a)),
      });
    });

    // List all agents
    this.app.get('/agents', (req: Request, res: Response) => {
      const limit = parseInt(String(req.query.limit || '50')) || 50;
      const offset = parseInt(String(req.query.offset || '0')) || 0;
      const all = this.store.list();
      const page = all.slice(offset, offset + limit);

      res.json({
        total: all.length,
        count: page.length,
        offset,
        agents: page.map((a) => this.publicView(a)),
      });
    });

    // Get a specific agent
    this.app.get('/agents/:id', (req: Request, res: Response) => {
      const agent = this.store.get(String(req.params.id));
      if (!agent) {
        res.status(404).json({ error: 'Agent not found' });
        return;
      }
      res.json(this.publicView(agent));
    });

    // Delete an agent (requires admin token)
    this.app.delete('/agents/:id', this.adminAuth.bind(this), (req: Request, res: Response) => {
      const agent = this.store.get(String(req.params.id));
      if (!agent) {
        res.status(404).json({ error: 'Agent not found' });
        return;
      }
      if (agent.ownerKey) {
        this.keyStore.decrementCount(agent.ownerKey);
      }
      this.store.delete(String(req.params.id));
      console.log(`  🗑️  Removed: ${agent.name}`);
      res.json({ status: 'deleted', name: agent.name });
    });

    // Agent self-unregister (by URL, requires matching API key if agent has owner)
    this.app.post('/agents/unregister', (req: Request, res: Response) => {
      const { url } = req.body;
      if (!url) {
        res.status(400).json({ error: 'Provide url' });
        return;
      }
      const agent = this.store.getByUrl(url);
      if (!agent) {
        res.status(404).json({ error: 'Agent not registered' });
        return;
      }

      // If agent has an owner, verify the key matches
      const apiKeyHeader = this.extractApiKey(req);
      if (agent.ownerKey && apiKeyHeader !== agent.ownerKey) {
        res.status(403).json({ error: 'Only the agent owner can unregister it' });
        return;
      }

      // Decrement the key's agent count
      if (agent.ownerKey) {
        this.keyStore.decrementCount(agent.ownerKey);
      }

      this.store.delete(agent.id);
      console.log(`  👋 Self-unregistered: ${agent.name}`);
      res.json({ status: 'unregistered', name: agent.name });
    });

    // Registry stats
    this.app.get('/stats', (req: Request, res: Response) => {
      const counts = this.store.statusCounts();
      const agents = this.store.list();
      const allTags = new Set<string>();
      let totalSkills = 0;
      for (const agent of agents) {
        totalSkills += agent.skills.length;
        for (const tag of agent.tags) allTags.add(tag);
      }

      res.json({
        totalAgents: agents.length,
        totalSkills,
        uniqueTags: allTags.size,
        topTags: [...allTags].slice(0, 20),
        ...counts,
      });
    });
  }

  // ── Helpers ────────────────────────────────────────────

  private adminAuth(req: Request, res: Response, next: NextFunction): void {
    if (!this.config.adminToken) {
      res.status(403).json({ error: 'Admin endpoint not configured' });
      return;
    }
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (token !== this.config.adminToken) {
      res.status(403).json({ error: 'Invalid admin token' });
      return;
    }
    next();
  }

  private extractApiKey(req: Request): string | null {
    return (req.headers['x-api-key'] as string) || null;
  }

  private publicView(agent: RegisteredAgent): Record<string, unknown> {
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      url: agent.url,
      version: agent.version,
      provider: agent.provider,
      skills: agent.skills,
      tags: agent.tags,
      authRequired: agent.authRequired,
      status: agent.status,
      registeredAt: agent.registeredAt,
      lastSeenAt: agent.lastSeenAt,
      // Show owner info but never the key
      owner: agent.ownerName
        ? {
            name: agent.ownerName,
            organization: agent.ownerOrganization,
          }
        : undefined,
    };
  }

  private extractTags(skills: any[]): string[] {
    const tags = new Set<string>();
    for (const skill of skills) {
      if (skill.tags) {
        for (const tag of skill.tags) {
          tags.add(tag.toLowerCase());
        }
      }
    }
    return [...tags];
  }

  // ── Health Checks ──────────────────────────────────────

  private async runHealthChecks(): Promise<void> {
    const agents = this.store.list();
    if (agents.length === 0) return;

    console.log(`  🏥 Running health checks on ${agents.length} agents...`);
    let online = 0;
    let offline = 0;

    for (const agent of agents) {
      try {
        const healthUrl = `${agent.url}/health`;
        const response = await fetch(healthUrl, {
          signal: AbortSignal.timeout(5_000),
        });

        if (response.ok) {
          agent.status = 'online';
          agent.lastSeenAt = new Date().toISOString();
          online++;
        } else {
          agent.status = 'offline';
          offline++;
        }
      } catch {
        agent.status = 'offline';
        offline++;
      }

      this.store.set(agent);
    }

    console.log(`  🏥 Health check done: ${online} online, ${offline} offline`);
  }
}
