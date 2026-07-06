# Nornir — Agent Instructions

## What This Is

Intelligent calendar assistant that connects fragmented info sources (email, calendars, notes) and emits contextual alerts. It **understands** your time, not just displays it.

## Core Domain Model

Events are classified into three temporal dimensions (Norse mythology):

- **Urd** (Past) — history, pattern analysis, summaries
- **Verdandi** (Present) — daily dashboard, real-time alerts
- **Skuld** (Future) — smart reminders, conflict detection, proactive notifications

All code, schemas, and naming should respect this Urd/Verdandi/Skuld taxonomy.

## Planned Stack

| Layer | Tech |
|-------|------|
| Runtime | Node.js (TypeScript) |
| Frontend | React |
| AI/Orchestration | LangGraph |
| LLM Provider | OpenRouter |
| Integrations | Nango (primary), Composio (backup MCP) |
| Database | TBD (likely Postgres) |

## Architecture

**Monorepo** — single repo, multiple packages.

## Local Environment

- Lives in `local-env/` directory
- Docker Compose for local development (db, Nango, etc.)
- App containers: use `node` base image with volume pointing to the app folder
- Always use `user: ${UID:-1000}:${GID:-1000}` in app containers to avoid file permission issues

## Secrets Management

- If a vault is needed, use **Bitwarden** (self-hosted)

## Dashboard Model

- Every user gets a **default general dashboard** on signup — shows all events from all connected integrations
- Users can create **custom dashboards** with filters to control which events appear
- Each dashboard is a filtered view of the same underlying event data

## Alerts

- Frontend must have permission to emit notifications/alerts to the user about events

## Integrations

- Users connect accounts via an integrations panel (Gmail, Google Calendar, etc.)
- The app reads from these integrations and generates events from the data

### Gmail

- LLM reads emails and generates events from content
- Must track read vs unread emails to avoid re-reading (token optimization)
- Webhook for real-time email receipt — process new emails immediately

### Calendar

- Read all events from user's connected calendars (Google Calendar, Outlook, etc.)

### Slack

- Read conversations involving the user
- Analyze messages to identify potential events (meetings, deadlines, action items)

### Platform Choice: Nango

**Deployment: Self-hosted**

**Decision: Use Nango for integration infrastructure.**

| Concern | Nango | Composio |
|---------|-------|----------|
| Focus | Product integrations for customer-facing apps | AI agent tool calling |
| Open source | Yes (self-hostable) | No (closed source tools) |
| Auth handling | OAuth, API keys, token refresh | OAuth |
| Data sync | Two-way, incremental | Tool calls only |
| Webhooks | Yes | No |
| Observability | OpenTelemetry, full logs | Basic traces |
| Compliance | SOC 2 Type II, HIPAA, GDPR | Not stated |
| MCP support | Yes (built-in) | Yes (primary focus) |

Nango is the better fit because Nornir is a product shipped to customers, not an internal agent. Nango provides the auth, syncing, and webhook infrastructure needed for production integrations. Composio is more suited for personal/internal AI agents with pre-built tool catalogs.

If Composio's pre-built tool actions are needed later for specific AI workflows, it can be added as a complementary layer — but Nango handles the core integration infrastructure.

### Nango Pricing (2026)

| Tier | Cost | Limits |
|------|------|--------|
| Free | $0/mo | 10 connections, 100k requests, 10h compute, 100k records |
| Starter | $50/mo | 20 connections, 200k requests, 20h compute |
| Self-hosted | $0 | Own infra, limited features, Elastic License |

For dev/test, free tier suffices. For production with multiple users, Starter or self-hosted.

### Composio (Backup)

Composio is the backup option for MCP tool calling. Use it if Nango has limitations or issues with specific integrations. It provides pre-built tools across 1000+ apps but with closed source tools and no data sync/webhooks.

## Status

Only `INITIAL.md` exists. No package.json, no code, no DB schema yet.

### Next steps (in order):
1. Project setup (package.json, tsconfig, tooling)
2. Database schema
3. Nango integration
4. AI Engine (LangGraph)
5. Frontend
6. Alert system

## Git Workflow

**Gitflow is mandatory.** No exceptions.

### Branches

| Branch | Purpose | Protected |
|--------|---------|-----------|
| `main` | Production-ready code | Yes |
| `staging` | Pre-production / QA | Yes |
| `development` | Active development | Yes |

### Feature/Bugfix/Hotfix

- **Features**: branch from `development`, prefix `feature/`
- **Bugfixes** (non-urgent): branch from `development`, prefix `bugfix/`
- **Hotfixes** (urgent, production): branch from `main`, prefix `hotfix/`

### Agent Rules (STRICT)

- **NEVER** commit, push, create PR, or merge without explicit user request
- **NEVER** use `Co-authored-by` in commits or PRs
- Only perform git operations when user explicitly asks

## Testing

**TDD is mandatory.** Red-green-refactor loop for all features.

### Fix Rules

- **NEVER** adapt a test to make it pass unless you've verified the bug is in the code under test, not the test itself
- Investigate the actual source of failure before changing tests
