import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(here, '../data');
const dbPath = path.join(dataDir, 'db.json');
export const USERS = [
  { id: 'user_jahanzaib', name: 'Jahanzaib Ali', email: 'jahanzaib@example.com', initials: 'JA' },
  { id: 'user_sara', name: 'Sara Khan', email: 'sara@example.com', initials: 'SK' },
  { id: 'user_ahmed', name: 'Ahmed Raza', email: 'ahmed@example.com', initials: 'AR' }
];

function seed() {
  const now = new Date().toISOString();
  return { users: USERS, documents: [
    { id: 'doc_welcome', title: 'Welcome to Draftly', content: '<h1>Your workspace, thoughtfully simple.</h1><p>This is your collaborative document space. Create a document, import a text or Markdown file, or share a draft with a teammate.</p><ul><li>Use the toolbar to format your writing.</li><li>Your changes are saved automatically.</li><li>Switch users from the profile menu to test shared access.</li></ul><p>Happy writing!</p>', ownerId: 'user_jahanzaib', sharedWith: ['user_sara'], createdAt: now, updatedAt: now },
    { id: 'doc_notes', title: 'Product Planning Notes', content: '<h2>Product planning</h2><p>Capture ideas, decisions, and next steps in one place.</p><ol><li>Define the smallest useful release.</li><li>Validate the core workflow.</li><li>Ship, learn, and iterate.</li></ol>', ownerId: 'user_jahanzaib', sharedWith: [], createdAt: now, updatedAt: now }
  ] };
}

export function readDb() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbPath)) writeDb(seed());
  try { return JSON.parse(fs.readFileSync(dbPath, 'utf8')); }
  catch { const fresh = seed(); writeDb(fresh); return fresh; }
}
export function writeDb(db) {
  fs.mkdirSync(dataDir, { recursive: true });
  const temp = `${dbPath}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(db, null, 2));
  fs.renameSync(temp, dbPath);
}
export const makeId = () => crypto.randomUUID();
export function canRead(doc, userId) { return doc.ownerId === userId || doc.sharedWith.includes(userId); }
export function canWrite(doc, userId) { return doc.ownerId === userId || doc.sharedWith.includes(userId); }
