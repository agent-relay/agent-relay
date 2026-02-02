/**
 * AgentRegistry — HTTP server for agent registration and discovery.
 */

import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AgentStore } from './store.js';
import type {
  RegistryConfig,
  RegisteredAgent,
  RegisterRequest,
  AgentSkill,
} from './types.js';

export class AgentRegistry {
  private store: AgentStore;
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
    };

    this.store = new AgentStore(this.config.dataFile || undefined);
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
        console.log(`   Storage: ${this.config.dataFile || 'in-memory'}`);
        console.log(`\n   Register:  POST http://localhost:${listenPort}/agents`);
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

    // Register an agent
    this.app.post('/agents', async (req: Request, res: Response) => {
      try {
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
        };

        this.store.set(agent);

        const statusCode = existing ? 200 : 201;
        console.log(`  ${existing ? '🔄' : '➕'} ${agent.name} (${baseUrl})`);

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
      this.store.delete(String(req.params.id));
      console.log(`  🗑️  Removed: ${agent.name}`);
      res.json({ status: 'deleted', name: agent.name });
    });

    // Agent self-unregister (by URL, no admin needed)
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
