import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from '../src/app.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let server, base;
before(async () => {
  const dataDir = path.resolve(here, '../data'); fs.mkdirSync(dataDir, { recursive: true });
  try { fs.unlinkSync(path.join(dataDir, 'db.json')); } catch {}
  server = app.listen(0); await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });
const request = (url, user='user_jahanzaib', options={}) => fetch(`${base}${url}`, { ...options, headers: { 'x-user-id': user, ...(options.headers || {}) } });

test('creates a document, persists it, and enforces shared access', async () => {
  const createdRes = await request('/api/documents', 'user_jahanzaib', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Test plan' }) });
  assert.equal(createdRes.status, 201);
  const created = await createdRes.json();
  const saveRes = await request(`/api/documents/${created.id}`, 'user_jahanzaib', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: '<h1>Saved content</h1>' }) });
  assert.equal(saveRes.status, 200);
  const denied = await request(`/api/documents/${created.id}`, 'user_sara');
  assert.equal(denied.status, 404);
  const share = await request(`/api/documents/${created.id}/share`, 'user_jahanzaib', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sara@example.com' }) });
  assert.equal(share.status, 200);
  const allowed = await request(`/api/documents/${created.id}`, 'user_sara');
  assert.equal(allowed.status, 200);
  assert.match((await allowed.json()).content, /Saved content/);
});

test('rejects unsupported upload formats', async () => {
  const body = new FormData(); body.append('file', new Blob(['binary']), 'file.pdf');
  const response = await request('/api/import', 'user_jahanzaib', { method: 'POST', body });
  assert.equal(response.status, 400);
});
