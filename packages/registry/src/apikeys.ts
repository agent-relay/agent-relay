/**
 * API Key management for the registry.
 *
 * Flow:
 *   1. POST /keys → { name, email, organization? } → returns API key
 *   2. Use key in X-API-Key header for registration/updates/deletes
 *   3. Agents are bound to the key that registered them
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { randomBytes } from 'crypto';

export interface ApiKey {
  /** The key itself (ar_...) */
  key: string;

  /** Who owns this key */
  name: string;

  /** Email (for contact/recovery) */
  email: string;

  /** Optional organization */
  organization?: string;

  /** When the key was created */
  createdAt: string;

  /** Last time the key was used */
  lastUsedAt: string;

  /** How many agents this key has registered */
  agentCount: number;

  /** Max agents this key can register (0 = unlimited) */
  maxAgents: number;

  /** Is this key active? */
  active: boolean;
}

export class ApiKeyStore {
  private keys = new Map<string, ApiKey>();
  private emailIndex = new Map<string, string>(); // email → key
  private dataFile: string | null;
  private dirty = false;

  constructor(dataFile?: string) {
    this.dataFile = dataFile || null;
    if (this.dataFile) this.load();
  }

  /** Create a new API key */
  create(name: string, email: string, organization?: string): ApiKey {
    // Check if email already has a key
    const existingKey = this.emailIndex.get(email.toLowerCase());
    if (existingKey) {
      const existing = this.keys.get(existingKey);
      if (existing) return existing; // Return existing key for this email
    }

    const key: ApiKey = {
      key: this.generateKey(),
      name,
      email: email.toLowerCase(),
      organization,
      createdAt: new Date().toISOString(),
      lastUsedAt: new Date().toISOString(),
      agentCount: 0,
      maxAgents: 10, // Default limit
      active: true,
    };

    this.keys.set(key.key, key);
    this.emailIndex.set(key.email, key.key);
    this.dirty = true;
    this.save();

    return key;
  }

  /** Validate a key and return it if valid */
  validate(key: string): ApiKey | null {
    const apiKey = this.keys.get(key);
    if (!apiKey || !apiKey.active) return null;

    // Update last used
    apiKey.lastUsedAt = new Date().toISOString();
    this.dirty = true;
    this.save();

    return apiKey;
  }

  /** Check if a key can register more agents */
  canRegister(key: string): boolean {
    const apiKey = this.keys.get(key);
    if (!apiKey || !apiKey.active) return false;
    if (apiKey.maxAgents === 0) return true; // Unlimited
    return apiKey.agentCount < apiKey.maxAgents;
  }

  /** Increment the agent count for a key */
  incrementCount(key: string): void {
    const apiKey = this.keys.get(key);
    if (apiKey) {
      apiKey.agentCount++;
      this.dirty = true;
      this.save();
    }
  }

  /** Decrement the agent count for a key */
  decrementCount(key: string): void {
    const apiKey = this.keys.get(key);
    if (apiKey && apiKey.agentCount > 0) {
      apiKey.agentCount--;
      this.dirty = true;
      this.save();
    }
  }

  /** Get a key by value */
  get(key: string): ApiKey | undefined {
    return this.keys.get(key);
  }

  /** Deactivate a key */
  deactivate(key: string): boolean {
    const apiKey = this.keys.get(key);
    if (!apiKey) return false;
    apiKey.active = false;
    this.dirty = true;
    this.save();
    return true;
  }

  /** List all keys (admin) */
  list(): ApiKey[] {
    return [...this.keys.values()];
  }

  /** Count active keys */
  count(): number {
    return [...this.keys.values()].filter((k) => k.active).length;
  }

  // ── Key Generation ────────────────────────────────────

  private generateKey(): string {
    // Format: ar_xxxxxxxxxxxxxxxxxxxxxxxxxxxx (32 random hex chars)
    return `ar_${randomBytes(16).toString('hex')}`;
  }

  // ── Persistence ────────────────────────────────────────

  private load(): void {
    if (!this.dataFile) return;
    const keysFile = this.dataFile.replace(/\.json$/, '-keys.json');
    if (!existsSync(keysFile)) return;
    try {
      const data = JSON.parse(readFileSync(keysFile, 'utf-8'));
      if (Array.isArray(data)) {
        for (const key of data) {
          this.keys.set(key.key, key);
          this.emailIndex.set(key.email, key.key);
        }
      }
      console.log(`  🔑 Loaded ${this.keys.size} API keys`);
    } catch (err: any) {
      console.error(`  ⚠️  Failed to load keys: ${err.message}`);
    }
  }

  private save(): void {
    if (!this.dataFile || !this.dirty) return;
    const keysFile = this.dataFile.replace(/\.json$/, '-keys.json');
    try {
      writeFileSync(keysFile, JSON.stringify(this.list(), null, 2));
      this.dirty = false;
    } catch (err: any) {
      console.error(`  ⚠️  Failed to save keys: ${err.message}`);
    }
  }
}
