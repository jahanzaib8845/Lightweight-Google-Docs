# Architecture & Product Decisions

## Product slice

Draftly focuses on the smallest coherent collaborative-document workflow: create a document, edit and format it, import existing text, share it with a teammate, and reopen it later. The interface separates the workspace dashboard from the writing surface so the main editing task remains calm and focused.

## System overview

```text
React + Vite client
  ├─ Dashboard, search, demo-user switcher
  ├─ Tiptap rich-text editor + debounced autosave
  └─ TXT/MD import and sharing dialogs
          │ HTTP JSON / multipart + x-user-id demo header
          ▼
Express API
  ├─ Document CRUD and validation
  ├─ Owner-only share/revoke operations
  ├─ Read/write access checks on every document route
  └─ Import parser and upload size/type restrictions
          │
          ▼
JSON persistence (server/data/db.json or DATA_DIR)
```

## Data model

- **User**: `id`, `name`, `email`, `initials`. Seeded demo accounts only.
- **Document**: `id`, `title`, `content` (Tiptap HTML), `ownerId`, `sharedWith` (user IDs), `createdAt`, `updatedAt`.
- Access is derived: `owned` when `ownerId` matches the current user, otherwise `shared` when the user ID is in `sharedWith`.

## Key decisions

1. **Tiptap for editing.** It provides a structured editor with a small toolbar surface and stores HTML so formatting survives reloads. The editor is intentionally not a Google Docs replica.
2. **Debounced autosave.** Editor updates are persisted after a short pause rather than sending a request on every keystroke. The UI exposes save state and errors.
3. **Seeded demo identities.** This keeps the assignment easy to review without external auth setup. The server still checks document access on every read/write route. The identity header is mock-only and must be replaced before production.
4. **TXT/MD import.** These formats are easy to validate and safely convert in a short timebox. DOCX parsing was deprioritized to protect the end-to-end flow.
5. **JSON persistence.** A file-backed store avoids requiring a paid database or external service and is easy to run locally. It is explicitly single-instance; PostgreSQL is the next step for concurrency and production scale.
6. **Single service deployment option.** Express can serve the compiled client and API together, simplifying reviewer access. A persistent disk is required so data survives host restarts.

## Access rules

- The owner can read, edit, share, and revoke access.
- A shared user can read and edit the document.
- Other users receive a not-found response, avoiding disclosure of document existence.
- Only the owner can manage the sharing list.

## Validation and reliability

- Document title is required and capped at 120 characters.
- Document content is capped at 500 KB.
- Uploads are capped at 2 MB and restricted to `.txt` and `.md`.
- Imported text is HTML-escaped before being wrapped in paragraphs.
- API tests exercise create/save, denied access, granting access, shared read, and rejected upload types.

## Next 2–4 hours

1. Replace mock identity headers with real server-side sessions and passwordless/email auth.
2. Move persistence to PostgreSQL with migrations and transaction-safe sharing records.
3. Add explicit viewer/editor roles and document deletion/ownership transfer.
4. Add version snapshots and optimistic concurrency protection for simultaneous edits.
5. Add browser-level end-to-end tests for editor formatting and file import.
