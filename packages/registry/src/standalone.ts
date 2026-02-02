/**
 * Standalone registry server.
 *
 * Run: node dist/standalone.js
 * Or:  REGISTRY_PORT=3002 DATA_FILE=./agents.json node dist/standalone.js
 */

import { AgentRegistry } from './registry.js';

const registry = new AgentRegistry({
  port: parseInt(process.env.REGISTRY_PORT || '3002'),
  dataFile: process.env.DATA_FILE || './registry-data.json',
  healthCheck: process.env.HEALTH_CHECK !== 'false',
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '300000'),
  adminToken: process.env.ADMIN_TOKEN || '',
  requireApiKey: process.env.REQUIRE_API_KEY === 'true',
});

registry.listen();

process.on('SIGINT', () => {
  console.log('\nShutting down registry...');
  registry.stop();
  process.exit(0);
});
