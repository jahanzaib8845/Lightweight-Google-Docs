# Draftly — Collaborative Document Workspace

A focused full-stack document workspace built for the **Full Stack Product Engineer** take-home assessment. It demonstrates document creation and editing, rich-text formatting, file import, owner-managed sharing, persistent storage, validation, automated tests, and a responsive interface.

## Video Demo Link: https://www.loom.com/share/bbf2bd17203f45289b28c62df2d95373

> **Delivery note:** This repository is a runnable source-code deliverable. A live deployment and walkthrough recording require access to your own hosting and recording accounts; no fake URLs or credentials are included. Follow the deployment and walkthrough checklists below before submitting.

## Product scope

### Implemented

- Create, open, rename, and edit documents.
- Rich text: bold, italic, underline, H1/H2, bulleted lists, numbered lists, and blockquotes.
- Autosave with a visible saving/saved/error state.
- Import `.txt` and `.md` files as editable documents (2 MB maximum).
- Seeded demo users and account switching.
- Share a document with another seeded user by email; shared documents appear in **Shared with me**.
- Owner-only sharing management and access revocation.
- API-level access checks: users can only read or edit documents they own or that have been shared with them.
- JSON-file persistence that survives refresh and process restarts when the data directory is persistent.
- Responsive dashboard/editor, empty states, search, validation, upload limits, and error feedback.
- Automated API tests covering document creation, content persistence, sharing authorization, and rejected file formats.

### Intentionally out of scope

Real-time simultaneous editing, production identity/authentication, granular viewer/commenter roles, DOCX/PDF import, document version history, comments, and enterprise audit logs. The demo account switcher is deliberately mocked and is not a security boundary for production use.

## Requirements

- Node.js 20 or newer (Node 22 LTS recommended)
- npm 10 or newer

## Run locally

From the repository root:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:4000** and Vite proxies `/api` requests to it.

To run the production client build and serve it from the API server:

```bash
npm run build
npm start
```

Then open **http://localhost:4000**.

## Demo accounts

The user switcher at the bottom of the sidebar lets you switch between these seeded demo users:

| Name | Email | User ID |
|---|---|---|
| Jahanzaib Ali | `jahanzaib@example.com` | `user_jahanzaib` |
| Sara Khan | `sara@example.com` | `user_sara` |
| Ahmed Raza | `ahmed@example.com` | `user_ahmed` |

The seeded workspace contains two documents owned by Jahanzaib; the welcome document is shared with Sara. To demonstrate sharing, sign in as Jahanzaib, open a document, select **Share**, and add `sara@example.com` or `ahmed@example.com`. Switch to that account to see the document under **Shared with me**. Shared users can edit; only the owner can grant or revoke access.

## Tests

```bash
npm test
```

The tests use Node's built-in test runner and start an ephemeral local API server. They reset the local test JSON database in `server/data/db.json`; do not run tests while relying on that file as important demo data.

## File import behavior

The UI accepts `.txt` and `.md` files up to 2 MB. Text is safely escaped before being inserted as document HTML. Markdown import supports headings and simple paragraph/list lines; it is intentionally not a full CommonMark parser. Unsupported file extensions and oversized uploads return visible errors.

## Persistence and storage

By default, data is stored in `server/data/db.json`. The store creates the file and seeds demo users/documents on first run. Set `DATA_DIR` to a persistent writable directory in production (for example `/var/data`) and attach a persistent disk to that path on your host. This JSON store is suitable for a small single-instance assessment demo; use PostgreSQL and transactional migrations for multi-instance/production workloads.

## Deployment

### Single service (Render or similar)

A starter Render Blueprint is included in [`render.yaml`](render.yaml); review its settings before deploying.

The Express server can serve the built Vite frontend and API from one service.

- Build command: `npm install && npm install --prefix server && npm install --prefix client && npm run build`
- Start command: `npm start`
- Health check path: `/api/health`
- Add a persistent disk mounted at `/var/data` and set `DATA_DIR=/var/data`.
- Use Node 20+.

After deployment, verify the root URL loads the app and `/api/health` returns `{ "status": "ok", "service": "ajaia-docs-api" }`.

### Separate frontend/backend

If deploying the Vite frontend separately, set `VITE_API_URL` at frontend build time to the backend origin (no trailing slash), for example `https://your-api-host.example`. The backend uses permissive CORS for this assessment demo. Set a persistent `DATA_DIR` on the backend. Do not treat the seeded-user header as real authentication.

## Suggested reviewer walkthrough

1. Open the dashboard and create a new document.
2. Rename it and demonstrate bold, italic, underline, headings, and lists.
3. Wait for the **All changes saved** indicator, refresh, and reopen it.
4. Import a `.txt` or `.md` file and edit the imported content.
5. Share a document with `sara@example.com`.
6. Switch to Sara and open the document from **Shared with me**; edit it.
7. Switch back to Jahanzaib and revoke Sara's access; verify it is no longer visible to Sara.
8. Briefly show the test command and architecture/AI workflow notes.

## Known limitations / next steps

- Authentication is mocked by a user selector and `x-user-id` header. Replace with a trusted server-side session provider before real use.
- The JSON store is single-instance only and has no cross-process locking. Move to PostgreSQL for concurrent/multi-instance usage.
- Shared access is editor access; add role-based viewer/commenter permissions next.
- Add DOCX import, version history, and real-time presence only after the core workflow is stable.

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the system design and tradeoffs, and [`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md) for the AI workflow reflection template. Update the AI note to reflect the tools and verification steps you actually used before submission.
