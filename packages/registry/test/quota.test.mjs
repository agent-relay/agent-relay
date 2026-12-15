import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AgentRegistry } from '../dist/index.js';

const ADMIN = 'admin-secret';

async function start() {
  const registry = new AgentRegistry({ healthCheck: false, adminToken: ADMIN });
  const server = registry.getApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, close: () => new Promise((r) => server.close(r)) };
}

async function call(base, method, path, { key, admin, body } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (key) headers['x-api-key'] = key;
  if (admin) headers.authorization = `Bearer ${ADMIN}`;
  const res = await fetch(base + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}

const card = (n, desc = 'd') => ({
  agentCard: {
    name: `agent-${n}`,
    description: desc,
    url: `http://agent-${n}.example.test`,
    skills: [{ id: 's', name: 's' }],
  },
});

async function newKey(base) {
  const r = await call(base, 'POST', '/keys', {
    body: { name: 'T', email: 't@example.com' },
  });
  return r.json.key;
}

async function fillToLimit(base, key) {
  const ids = [];
  for (let i = 0; i < 10; i++) {
    const r = await call(base, 'POST', '/agents', { key, body: card(i) });
    assert.equal(r.status, 201);
    ids.push(r.json.id);
  }
  return ids;
}

const count = async (base, key) => (await call(base, 'GET', '/keys/me', { key })).json.agentCount;

test('key at maxAgents can update an agent it owns; new agent still 403', async () => {
  const { base, close } = await start();
  try {
    const key = await newKey(base);
    await fillToLimit(base, key);
    assert.equal(await count(base, key), 10);

    const upd = await call(base, 'POST', '/agents', { key, body: card(3, 'changed') });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.status, 'updated');
    assert.equal(await count(base, key), 10);

    const extra = await call(base, 'POST', '/agents', { key, body: card(99) });
    assert.equal(extra.status, 403);
    assert.equal(await count(base, key), 10);
  } finally {
    await close();
  }
});

test('admin DELETE /agents/:id releases the owner key quota', async () => {
  const { base, close } = await start();
  try {
    const key = await newKey(base);
    const ids = await fillToLimit(base, key);

    const del = await call(base, 'DELETE', `/agents/${ids[0]}`, { admin: true });
    assert.equal(del.status, 200);
    assert.equal(await count(base, key), 9);

    const again = await call(base, 'POST', '/agents', { key, body: card(99) });
    assert.equal(again.status, 201);

    for (const id of ids.slice(1)) {
      await call(base, 'DELETE', `/agents/${id}`, { admin: true });
    }
    await call(base, 'DELETE', `/agents/${again.json.id}`, { admin: true });
    assert.equal(await count(base, key), 0);
  } finally {
    await close();
  }
});
