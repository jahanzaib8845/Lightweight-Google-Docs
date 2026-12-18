# Full Stack Product Engineer Submission

**Candidate:** Jahanzaib Ali  
**Project:** Draftly — Collaborative Document Workspace

## Included

- `client/` — React + Vite frontend and Tiptap editor.
- `server/` — Express API, file import, access control, seeded users, JSON persistence, and automated tests.
- `README.md` — setup, run, demo accounts, testing, deployment, and limitations.
- `docs/ARCHITECTURE.md` — architecture, data model, product decisions, access rules, and next steps.
- `docs/AI_WORKFLOW.md` — AI workflow reflection and verification checklist (candidate must personalize truthfully).
- `SUBMISSION.md` — this deliverables index.
- `render.yaml` — optional Render deployment blueprint.
- `.github/workflows/ci.yml` — CI workflow for tests and frontend build.
- `WALKTHROUGH_URL.txt` — placeholder to replace with the recorded video URL.

## Links to complete before submitting

- **Live product URL:** TODO — deploy the application and paste the public URL here.
- **Walkthrough video:** TODO — record a 3–5 minute walkthrough and paste the public URL in `WALKTHROUGH_URL.txt`.
- **Google Drive folder:** TODO — upload this repository/source and supporting files to one folder, then paste its share link if the assessment portal requests it.

## Reviewer access

Switch between the seeded accounts using the profile menu:

- Owner: `jahanzaib@example.com`
- Shared user: `sara@example.com`
- Additional user: `ahmed@example.com`

No password is required in this mock-auth assessment build. This is intentionally not production authentication.

## Feature status

| Requirement | Status |
|---|---|
| Create, rename, edit, save, reopen | Implemented |
| Rich-text formatting | Implemented |
| TXT/MD import | Implemented |
| Owner and shared-user distinction | Implemented |
| Grant/revoke access | Implemented |
| Persistence across refresh/restart | Implemented with persistent data directory |
| Automated tests | Included; run `npm test` |
| Local setup documentation | Included |
| Architecture note | Included |
| AI workflow note | Included; personalize with actual tools and checks |
| Live deployment | Candidate action required |
| Walkthrough video | Candidate action required |

## Known limitations

- Authentication is mocked with seeded accounts and a request header.
- JSON persistence is intended for a single server instance, not horizontally scaled production traffic.
- Only TXT and Markdown import are supported; no DOCX/PDF import.
- Shared users have edit access; granular roles and real-time collaboration are not included.

## Final verification before portal submission

- [ ] Replace all TODO links with real URLs.
- [ ] Personalize `docs/AI_WORKFLOW.md` to match the tools actually used.
- [ ] Run `npm test` and `npm run build` successfully.
- [ ] Test all core flows on the deployed application.
- [ ] Confirm persistent storage works after a deployment restart.
