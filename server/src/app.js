import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDb, writeDb, USERS, makeId, canRead, canWrite } from './store.js';

export const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  req.userId = req.header('x-user-id') || 'user_jahanzaib';
  if (!USERS.some(u => u.id === req.userId)) return res.status(401).json({ error: 'Unknown demo user. Select a seeded account.' });
  next();
});
const publicDoc = (doc, db) => ({ ...doc, owner: db.users.find(u => u.id === doc.ownerId), sharedUsers: doc.sharedWith.map(id => db.users.find(u => u.id === id)).filter(Boolean) });

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'ajaia-docs-api' }));
app.get('/api/users', (_req, res) => res.json(USERS));
app.get('/api/documents', (req, res) => {
  const db = readDb();
  const docs = db.documents.filter(d => canRead(d, req.userId)).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json(docs.map(d => ({ ...publicDoc(d, db), access: d.ownerId === req.userId ? 'owned' : 'shared' })));
});
app.post('/api/documents', (req, res) => {
  const title = String(req.body?.title || 'Untitled document').trim().slice(0, 120);
  const now = new Date().toISOString();
  const doc = { id: makeId(), title: title || 'Untitled document', content: '<p></p>', ownerId: req.userId, sharedWith: [], createdAt: now, updatedAt: now };
  const db = readDb(); db.documents.push(doc); writeDb(db);
  res.status(201).json(publicDoc(doc, db));
});
app.get('/api/documents/:id', (req, res) => {
  const db = readDb(); const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc || !canRead(doc, req.userId)) return res.status(404).json({ error: 'Document not found or you do not have access.' });
  res.json(publicDoc(doc, db));
});
app.patch('/api/documents/:id', (req, res) => {
  const db = readDb(); const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc || !canWrite(doc, req.userId)) return res.status(404).json({ error: 'Document not found or you do not have access.' });
  if (typeof req.body?.title === 'string') {
    const title = req.body.title.trim();
    if (!title || title.length > 120) return res.status(400).json({ error: 'Title must be between 1 and 120 characters.' });
    doc.title = title;
  }
  if (typeof req.body?.content === 'string') {
    if (req.body.content.length > 500000) return res.status(413).json({ error: 'Document content is too large.' });
    doc.content = req.body.content;
  }
  doc.updatedAt = new Date().toISOString(); writeDb(db);
  res.json(publicDoc(doc, db));
});
app.post('/api/documents/:id/share', (req, res) => {
  const db = readDb(); const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc || doc.ownerId !== req.userId) return res.status(404).json({ error: 'Only the document owner can manage sharing.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const target = db.users.find(u => u.email.toLowerCase() === email);
  if (!target) return res.status(404).json({ error: 'No demo user found with that email. Try sara@example.com or ahmed@example.com.' });
  if (target.id === doc.ownerId) return res.status(400).json({ error: 'You already own this document.' });
  if (!doc.sharedWith.includes(target.id)) doc.sharedWith.push(target.id);
  doc.updatedAt = new Date().toISOString(); writeDb(db);
  res.json(publicDoc(doc, db));
});
app.delete('/api/documents/:id/share/:userId', (req, res) => {
  const db = readDb(); const doc = db.documents.find(d => d.id === req.params.id);
  if (!doc || doc.ownerId !== req.userId) return res.status(404).json({ error: 'Only the document owner can manage sharing.' });
  doc.sharedWith = doc.sharedWith.filter(id => id !== req.params.userId);
  doc.updatedAt = new Date().toISOString(); writeDb(db); res.json(publicDoc(doc, db));
});
app.post('/api/import', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a .txt or .md file to import.' });
  const name = req.file.originalname || 'Imported document.txt';
  const ext = name.toLowerCase().split('.').pop();
  if (!['txt', 'md'].includes(ext)) return res.status(400).json({ error: 'Only .txt and .md files are supported.' });
  const text = req.file.buffer.toString('utf8').replace(/\u0000/g, '');
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const content = ext === 'md' ? markdownToHtml(text) : escaped.split(/\r?\n/).map(line => line ? `<p>${line}</p>` : '<p></p>').join('');
  const now = new Date().toISOString();
  const doc = { id: makeId(), title: name.replace(/\.(txt|md)$/i, '').slice(0,120) || 'Imported document', content, ownerId: req.userId, sharedWith: [], createdAt: now, updatedAt: now };
  const db = readDb(); db.documents.push(doc); writeDb(db); res.status(201).json(publicDoc(doc, db));
});
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => { if (req.path.startsWith('/api/')) return next(); res.sendFile(path.join(clientDist, 'index.html'), err => err && next()); });

function markdownToHtml(markdown) {
  return markdown.split(/\r?\n/).map(line => {
    const safe = line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    if (/^### /.test(line)) return `<h3>${safe.slice(4)}</h3>`;
    if (/^## /.test(line)) return `<h2>${safe.slice(3)}</h2>`;
    if (/^# /.test(line)) return `<h1>${safe.slice(2)}</h1>`;
    if (/^[-*] /.test(line)) return `<p>• ${safe.slice(2)}</p>`;
    if (/^\d+\. /.test(line)) return `<p>${safe}</p>`;
    return line ? `<p>${safe}</p>` : '<p></p>';
  }).join('');
}
export default app;
