/**
 * Agent store — in-memory with optional file persistence.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import type { RegisteredAgent, SearchQuery } from './types.js';

export class AgentStore {
  private agents = new Map<string, RegisteredAgent>();
  private dataFile: string | null;
  private dirty = false;

  constructor(dataFile?: string) {
    this.dataFile = dataFile || null;
    if (this.dataFile) this.load();
  }

  /** Get an agent by ID */
  get(id: string): RegisteredAgent | undefined {
    return this.agents.get(id);
  }

  /** Get an agent by URL */
  getByUrl(url: string): RegisteredAgent | undefined {
    const normalized = this.normalizeUrl(url);
    for (const agent of this.agents.values()) {
      if (this.normalizeUrl(agent.url) === normalized) return agent;
    }
    return undefined;
  }

  /** Add or update an agent */
  set(agent: RegisteredAgent): void {
    this.agents.set(agent.id, agent);
    this.dirty = true;
    this.save();
  }

  /** Remove an agent */
  delete(id: string): boolean {
    const deleted = this.agents.delete(id);
    if (deleted) {
      this.dirty = true;
      this.save();
    }
    return deleted;
  }

  /** List all agents */
  list(): RegisteredAgent[] {
    return [...this.agents.values()];
  }

  /** Search agents */
  search(query: SearchQuery): RegisteredAgent[] {
    let results = this.list();

    // Free-text search
    if (query.q) {
      const q = query.q.toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);

      results = results.filter((agent) => {
        const searchable = [
          agent.name,
          agent.description,
          ...agent.tags,
          ...agent.skills.map((s) => `${s.name} ${s.description}`),
          agent.provider?.organization || '',
        ]
          .join(' ')
          .toLowerCase();

        return terms.every((term) => searchable.includes(term));
      });
    }

    // Tag filter
    if (query.tags && query.tags.length > 0) {
      const queryTags = query.tags.map((t) => t.toLowerCase());
      results = results.filter((agent) =>
        queryTags.some((tag) => agent.tags.some((t) => t.toLowerCase() === tag))
      );
    }

    // Skill filter
    if (query.skill) {
      const skillId = query.skill.toLowerCase();
      results = results.filter((agent) =>
        agent.skills.some((s) => s.id.toLowerCase() === skillId)
      );
    }

    // Sort: online first, then by name
    results.sort((a, b) => {
      if (a.status === 'online' && b.status !== 'online') return -1;
      if (b.status === 'online' && a.status !== 'online') return 1;
      return a.name.localeCompare(b.name);
    });

    // Pagination
    const offset = query.offset || 0;
    const limit = query.limit || 50;
    return results.slice(offset, offset + limit);
  }

  /** Get total count */
  count(): number {
    return this.agents.size;
  }

  /** Get counts by status */
  statusCounts(): Record<string, number> {
    const counts: Record<string, number> = { online: 0, offline: 0, unknown: 0 };
    for (const agent of this.agents.values()) {
      counts[agent.status] = (counts[agent.status] || 0) + 1;
    }
    return counts;
  }

  // ── Persistence ────────────────────────────────────────

  private load(): void {
    if (!this.dataFile || !existsSync(this.dataFile)) return;
    try {
      const data = JSON.parse(readFileSync(this.dataFile, 'utf-8'));
      if (Array.isArray(data)) {
        for (const agent of data) {
          this.agents.set(agent.id, agent);
        }
      }
      console.log(`  📂 Loaded ${this.agents.size} agents from ${this.dataFile}`);
    } catch (err: any) {
      console.error(`  ⚠️  Failed to load data file: ${err.message}`);
    }
  }

  private save(): void {
    if (!this.dataFile || !this.dirty) return;
    try {
      writeFileSync(this.dataFile, JSON.stringify(this.list(), null, 2));
      this.dirty = false;
    } catch (err: any) {
      console.error(`  ⚠️  Failed to save data file: ${err.message}`);
    }
  }

  private normalizeUrl(url: string): string {
    return url.replace(/\/$/, '').toLowerCase();
  }
}
