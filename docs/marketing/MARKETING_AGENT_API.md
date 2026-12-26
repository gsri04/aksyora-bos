# Marketing workspace API (v0.2 foundation)

All routes are mounted under `/api/marketing` and require a valid AKSYORA bearer session. Data is isolated by the authenticated workspace. Never send credentials from a browser to an AI or social provider.

## Database

Apply migration `database/008_marketing_workspace.sql` using the existing migration runner after configuring `DATABASE_URL`:

```bash
cd backend
npm run migrate
```

## Brand knowledge registry

- `GET /brand-profile` reads the workspace's approved brand profile (returns `null` until configured).
- `PUT /brand-profile` creates or updates positioning, tagline, audience, voice, product stage, approved capabilities and prohibited claims. Owner/admin only. Every update increments the profile version and creates an audit event.

The profile is workspace-scoped. Keep capability entries factual and update them when product status changes.

## Campaign workflow

- `GET /campaigns?status=draft` lists workspace campaigns. Supported statuses: `draft`, `pending_review`, `approved`, `rejected`.
- `POST /campaigns` creates a draft.
- `PATCH /campaigns/:id` edits only a draft or rejected campaign and resets it to draft.
- `POST /campaigns/:id/submit-review` runs server-side checks for known high-risk claims and moves an eligible draft to `pending_review`.
- `POST /campaigns/:id/review` accepts `{ "decision": "approved" | "rejected", "note": "..." }`. Owner/admin review only. The decision and note are stored in review history and the security audit trail.
- `GET /campaigns/:id/reviews` reads review history.

### Roles

- Owner/admin: read, manage and review campaigns; manage brand profile.
- Manager: read campaigns and brand profile.
- Employee: no marketing access by default.

## Safety boundaries

Approval is not publication. There is deliberately no publish, send, lead-import, ad-spend or social-network endpoint in this milestone. An approved campaign remains an approved internal record until a separately designed, permission-scoped publishing integration exists.

The server-side claim scanner is a narrow guardrail, not a fact checker or legal review. Human reviewers remain responsible for checking every claim and the current product status. Provider keys must never be placed in frontend code, browser storage, committed files or logs.

## Current integration status

The standalone `/marketing-agent.html` prototype reads the authenticated AKSYORA session token and connects to workspace campaign and brand-profile APIs. Signed-in users can list, create and edit eligible campaign drafts, submit drafts for human review, load or update brand positioning, and open a human review queue. The queue supports approve/reject decisions with optional reviewer notes and displays campaign review history. Server permissions remain authoritative; users without review permission cannot record decisions. Without a session, drafts remain local to the browser. The UI does not publish or send content. Database-backed use still requires migration `008_marketing_workspace.sql` to be applied in the configured environment.
