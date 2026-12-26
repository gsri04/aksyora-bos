# AKSYORA Marketing Agent: Product Specification

## Current prototype

The first Marketing Agent prototype is available at `/marketing-agent.html` when the Vite app is running. It provides:
- Campaign brief inputs for channel, objective, audience, topic and tone.
- Draft templates for LinkedIn, Instagram, YouTube, email and website copy.
- A seven-day content rhythm.
- Local-browser draft saving and copy actions.
- Clear development-status language and no-auto-publish safeguards.

**Important:** v0.1 is a deterministic, browser-side prototype. It is not connected to an AI model, social networks, email provider, CRM or scheduler. Do not describe it as autonomous or AI-powered in customer-facing marketing until those integrations exist and have been tested.

## Intended agent architecture

### 1. Marketing context and knowledge
Maintain an approved, versioned brand profile containing:
- Product positioning, tagline and target segments.
- Verified released capabilities and known limitations.
- Approved claims, proof points and prohibited claims.
- Brand voice, visual guidance and channel policies.
- Current launch stage, campaign goals and approved calls to action.

Every generated draft should carry its source context version and require review when product status changes.

### 2. Agent capabilities
- Market and competitor research with dated sources and confidence labels.
- Customer-segment hypotheses and interview question drafting.
- Campaign planning and channel-specific content generation.
- Editorial calendar and campaign brief generation.
- Landing-page, email and social draft creation.
- SEO topic and content outline suggestions.
- Lead qualification suggestions from consented, lawfully obtained business enquiries.
- Performance reporting from connected, authorised analytics.

### 3. Workflow
1. Read approved brand context and campaign objective.
2. Check claims against the verified capability register.
3. Generate a plan and draft assets.
4. Run policy checks for unsupported claims, personal data, spam, sensitive categories and brand consistency.
5. Save drafts with status `draft`.
6. Route to an authorised human reviewer.
7. Publish or send only after explicit approval and through a connected, permission-scoped integration.
8. Record actor, approval, content version, destination and outcome in an audit log.
9. Measure results and recommend changes; do not silently change campaign spend or targeting.

### 4. Approval boundaries
Human approval is mandatory before:
- Publishing posts, website changes or press statements.
- Sending emails, direct messages or sales outreach.
- Importing or contacting lead lists.
- Starting paid campaigns or changing budgets/bids.
- Making pricing, legal, security, privacy, compliance or product availability claims.
- Using customer names, logos, testimonials, screenshots or data.

The agent must never purchase ads, create accounts, impersonate people, scrape private contact details, send bulk unsolicited messages or bypass platform rules.

### 5. Security and privacy
- Store provider credentials only in server-side secret storage; never in browser local storage or source control.
- Use least-privilege OAuth scopes and revoke disconnected integrations.
- Collect only necessary business contact details with a clear purpose and retention policy.
- Respect consent, unsubscribe and applicable privacy/marketing laws.
- Redact secrets and personal data from logs.
- Keep tenant and workspace boundaries for agency or multi-business use.
- Provide deletion, export and access controls for stored campaign and lead data.

### 6. Suggested implementation phases
- **v0.1:** local draft studio and calendar prototype (implemented).
- **v0.2:** backend foundation implemented: workspace-scoped campaign records, brand knowledge registry, owner/admin approval workflow, review history and audit events. The migration must be applied in the deployment environment; the standalone prototype UI is not yet connected to these APIs.
- **v0.3:** connect the marketing UI to authenticated backend storage and review APIs, then add an explicitly configured AI provider for research summarisation and draft generation; strict output validation and cost limits.
- **v0.4:** connected analytics read-only integrations and performance summaries.
- **v0.5:** optional publishing integrations with explicit per-post approval, preview, retry safety and audit logs.
- **v1.0:** controlled campaign orchestration with human approval gates, spend caps and monitoring.

## Backend foundation delivered in v0.2

See [MARKETING_AGENT_API.md](./MARKETING_AGENT_API.md) for endpoint contracts and setup. The backend now stores workspace-scoped brand profiles, campaign drafts, review decisions and audit events. Approval does not publish content. The current UI remains a local browser prototype until the next integration milestone.

## Acceptance criteria for an actual AI agent
- It uses an explicitly configured AI provider; no hidden or hard-coded credentials.
- It distinguishes verified product facts from assumptions and labels uncertainty.
- It blocks unsupported claims and flags risky copy.
- It never publishes, messages, or spends without recorded human approval.
- It has workspace-scoped access controls and auditable actions.
- It can be paused or disabled immediately.
- It has rate, token and spend limits, error handling and safe retries.
- Tests cover prompt injection in research material, data leakage, unauthorised actions and tenant isolation.
