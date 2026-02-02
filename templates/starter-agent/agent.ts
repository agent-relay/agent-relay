/**
 * Your Agent — Edit this file to build your agent.
 *
 * Quick start:
 *   1. Edit agent.config.json with your agent's name and description
 *   2. Add your skills in the skills/ folder
 *   3. Register them below
 *   4. Run: npm start
 *
 * Your agent will be discoverable at:
 *   http://localhost:3000/.well-known/agent-card.json
 */

import { AgentRelay } from '@agent-relay/server';
import { readFileSync } from 'fs';

// Load config
const config = JSON.parse(readFileSync('./agent.config.json', 'utf-8'));

const relay = new AgentRelay({
  name: config.name,
  description: config.description,
  version: config.version,
  port: config.port || 3000,
  provider: config.provider,
  auth: config.auth,
});

// ─── Register your skills below ───────────────────────────

// Example: import and register a skill
import { echoSkill } from './skills/echo.js';
relay.skill(echoSkill);

// Add more skills:
// import { mySkill } from './skills/my-skill.js';
// relay.skill(mySkill);

// ─── Start the agent ──────────────────────────────────────

relay.listen();
