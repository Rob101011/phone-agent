# Phone Agent Project Plan

## 1. Product Goal

Build a multi-tenant phone-agent service for businesses. A business can configure an AI voice agent, use assigned phone numbers to place and receive calls, and review/listen to recorded conversations in a web client.

The first release should prove one end-to-end business workflow: configure a business and agent, receive or place a call, conduct a useful voice conversation, record it under an explicit recording policy, and let an authorized user find and play it later.

## Implementation Progress

Last updated: 2026-12-30

### Completed

- Created the React + TypeScript + Vite call-operations shell with responsive call-history, filters, and empty states.
- Created the ASP.NET Core minimal API scaffold targeting .NET 10 with Problem Details, CORS, and basic health routes.
- Added local PostgreSQL 19 Compose configuration and developer setup notes.
- Replaced the pre-existing WSL PostgreSQL 9.5.4 container with PostgreSQL 19.0 on port 5432. The `booking` database was migrated and verified; the old container and volume were retained for rollback.
- Created a separate `phone_agent` database and least-privilege `phone_agent_dev` role; the pre-existing `booking` database remains separate and untouched by the application.
- Wired EF Core/Npgsql into the API and added `/health/ready`, which checks database connectivity. Verified with the Windows .NET 10 SDK and the WSL PostgreSQL 19 service.

### Current constraints and next slice

- The Windows host now has .NET SDK 10.0.405 installed; local API build and run are verified.
- Docker is managed inside WSL; the Windows Docker CLI is not connected to that daemon. Use WSL Docker commands for the running database.
- The migrated `booking` database is pre-existing data and must not be used or modified by the phone-agent application. Create a separate `phone_agent` database and least-privilege application role.
- AWS/Terraform, authentication, telephony, AI providers, and recording are not configured. Do not enable paid/live integrations.
- Next: add the initial EF Core entities/schema/migration and authentication/tenant boundary before exposing business CRUD endpoints.

## 2. Scope and Defaults

### MVP scope

- Business accounts with isolated users, configuration, phone numbers, calls, and recordings.
- Authentication, business membership, and role-based access.
- A React, TypeScript, and Vite web client for setup and call history.
- Inbound and outbound voice calls through a telephony provider.
- An AI conversation loop with configurable business instructions, a clear way to reach a human or end the call, and graceful handling of provider/model failures.
- Call recording with business-configurable disclosure and recording policy; recording metadata and playback in the web client.
- Per-business call-minute and AI component usage metering, with cost attribution sufficient to calculate unit economics before automated customer billing is introduced.
- Call status, duration, direction, caller/callee numbers, agent, timestamps, and recording availability.
- Basic audit events for sensitive actions such as playback-link issuance and configuration changes.

### Out of initial scope

- General-purpose CRM, campaigns, bulk dialing, payment processing during calls, appointment integrations, advanced analytics, custom model training, and a mobile app. Automated customer billing is deferred until measured unit costs and the pricing model are approved.
- Call transcription, summaries, and searchable conversation text. Add only after the recording workflow and consent model are established.
- Claims of legal compliance without jurisdiction-specific review.

### Working technology defaults

Use these as the initial implementation choices unless repository constraints or a documented technical finding require a change:

- Monorepo with a .NET solution and a separately managed frontend package. Use Terraform for AWS infrastructure as code.
- `apps/web`: React + TypeScript + Vite.
- `apps/api`: ASP.NET Core Web API in C# for REST endpoints, call orchestration, provider adapters, and webhooks; all server-side application services use .NET/C#. Target a currently supported .NET LTS release and verify the installed SDK during setup.
- AWS hosting: serve the static web client from private S3 behind CloudFront; run the ASP.NET Core API and long-lived voice sessions as an ECS Fargate service behind an Application Load Balancer; use Amazon RDS for PostgreSQL, S3 for private recordings, Secrets Manager or Systems Manager Parameter Store for secrets, and CloudWatch for logs, metrics, and alarms.
- PostgreSQL with Entity Framework Core and the Npgsql provider for durable application data and migrations.
- Twilio as the first telephony adapter; keep provider-specific behavior behind an internal interface.
- Build and own the real-time voice orchestration in .NET: streaming speech recognition, turn-taking and interruption handling, text-model requests, and streaming speech synthesis. Use separate replaceable component adapters for STT, LLM, and TTS APIs; do not depend on a bundled third-party voice-agent product for the core call loop.
- Start with managed component APIs rather than operating GPU model infrastructure. Record actual cost, latency, quality, and failure rates by component; evaluate self-hosting a component only when measured volume shows a positive break-even after compute, staffing, and reliability costs.
- Store application recordings in private S3 buckets with encryption, lifecycle retention, and short-lived authorized playback access. Import recordings from the telephony provider after its recording callback when needed, then apply the configured provider-copy deletion policy.
- xUnit and ASP.NET Core `WebApplicationFactory` for API/integration tests; Vitest for frontend unit tests and Playwright for essential browser workflows.
- Docker Compose for local PostgreSQL and any required local dependencies.

Do not add Redis, a job queue, Kubernetes, GPU instances, or a complex service split until measured reliability, cost, or throughput data justifies them. Persist provider webhook events and make handlers idempotent from the start. Configure AWS Budgets and cost alarms before enabling live provider traffic.

## 3. Product Requirements

### Business and access

- A user belongs to one or more businesses. Every business-owned record is scoped to a business ID and checked server-side on every read and write.
- MVP roles: `owner` (manage business, members, numbers, agents, and calls) and `member` (view calls and listen to permitted recordings). Avoid relying on client-side filtering for authorization.
- A business can configure agent name, business description, operating instructions, supported language, greeting, escalation destination, and call-handling availability.

### Calling

- Support inbound calls to a business number and user-initiated outbound calls to a validated destination.
- Model call lifecycle explicitly: `queued`, `ringing`, `in_progress`, and terminal outcomes such as `completed`, `failed`, `busy`, `no_answer`, and `canceled`.
- Display provider status changes without assuming webhook delivery order. Duplicate events must not duplicate side effects; late events must not regress a terminal state.
- Agent behavior must identify itself as an AI where appropriate, follow the configured business instructions, avoid claiming unsupported capabilities, and offer a clear handoff or graceful ending path.
- Do not allow arbitrary outbound dialing or high-volume campaigns in the MVP. Apply destination validation, per-business limits, and provider-level safeguards.
- Implement the voice loop as product-owned orchestration: stream caller audio to STT, pass normalized turns and bounded conversation context to the text model, stream TTS output back, and support barge-in, timeouts, retries, handoff, and end-call. Keep provider implementations replaceable and test behavior with recorded/synthetic fixtures.

### Usage and unit economics

- Record billable call duration and metered component usage per business and call, including STT audio seconds, LLM input/output tokens, TTS characters or audio seconds, and telephony/recording usage where available.
- Store provider/model identifiers, quantities, timestamps, estimated unit cost, and reconciliation state. Make usage events idempotent and preserve enough detail to compare internal estimates with provider invoices.
- Provide internal reporting for cost per call and cost per connected minute by business and component. Configure spend/concurrency limits and alerts before live traffic.
- Use these measurements to set included minutes, overage price, minimum monthly charge, and target gross margin. Do not charge a customer based on an estimate that has not been reconciled and disclosed.

### Recording and playback

- Recording is a policy-controlled feature, not an accidental provider default. Before enabling it, define and implement applicable disclosure, consent, opt-out, and regional rules with qualified legal review.
- Make recording policy explicit per business and call. Support disabling recording. Where required by policy, do not start recording until the required disclosure/consent condition is met; stop or omit recording if consent is declined.
- Persist recording status independently from call status: `pending`, `ready`, `unavailable`, or `deleted`.
- Store only private recording references in the database; never expose storage credentials or permanent public URLs to the browser.
- Authenticate and authorize every playback request. Issue short-lived, narrowly scoped playback access and audit its issuance. Prevent cross-business access even when a caller guesses a recording ID.
- Define retention and deletion behavior before production. A delete action must remove or queue removal of the underlying media as well as update metadata; handle retries and report failures.
- The call details page must state when a recording is unavailable, still processing, expired, or deleted rather than presenting a broken player.

## 4. Architecture

```text
React/Vite web client
        | HTTPS
        v
CloudFront + private S3 web origin
        | HTTPS / WebSocket
        v
Application Load Balancer ---- ECS Fargate (.NET API + voice orchestration)
                                      |          |             |
                                      |          |             +-- CloudWatch
                                      |          +-- RDS PostgreSQL
                                      +-- private S3 recordings
                                      +-- Secrets Manager / Parameter Store
                                      +-- telephony adapter <---- provider webhooks / phone network
                                      +-- STT / LLM / TTS component adapters <---- external APIs
```

The load balancer and ECS service must support long-lived bidirectional WebSocket media streams as well as HTTPS webhooks. Keep provider SDKs and webhook payloads out of domain logic. Define internal interfaces for telephony, STT, LLM, TTS, voice sessions, and recording access, with provider-specific implementations behind them. Verify webhook signatures before processing. Persist the provider event or an idempotency key before triggering non-idempotent work.

The API owns authorization, business rules, call records, usage metering, recording metadata, and playback access. The browser never communicates directly with telephony or AI provider credentials. Treat call audio, phone numbers, transcripts, webhook bodies, and agent instructions as sensitive data. Use IAM task roles rather than long-lived AWS credentials; keep RDS private and recording buckets blocked from public access.

## 5. Initial Data Model

Use UUID primary keys and UTC timestamps. Include `createdAt` and `updatedAt` where applicable. Add indexes for common business-scoped queries.

- `User`: identity-provider subject or local-auth identifier, email, display name, timestamps.
- `Business`: name, timezone, recording policy/configuration, retention setting, timestamps.
- `Membership`: business ID, user ID, role; unique constraint on business/user.
- `Agent`: business ID, name, instructions, greeting, language, escalation destination, enabled state, timestamps.
- `PhoneNumber`: business ID, provider, provider number ID, E.164 number, capabilities, status; unique provider number ID.
- `Call`: business ID, agent ID, phone number ID, provider call ID, direction, status, from/to numbers, started/answered/ended timestamps, duration, failure code, recording consent/policy snapshot, timestamps. Provider call ID must be unique within its provider.
- `Recording`: business ID, call ID, provider/storage reference, status, duration, media type, size if available, created/ready/deleted timestamps, retention deadline. Do not store public access URLs.
- `ProviderEvent`: provider, provider event ID, event type, received timestamp, processing status, minimal payload or protected payload reference; unique provider/event ID for idempotency.
- `UsageEvent`: business ID, call ID, event/source, component and provider/model, quantity/unit, estimated cost/currency, occurred/recorded timestamps, reconciliation status, and idempotency key. Restrict access because these records inform customer billing and margin reports.
- `AuditEvent`: business ID, actor user ID when applicable, action, resource type/ID, timestamp, and minimal useful metadata. Never include secrets or raw audio.

Avoid storing audio bytes, full webhook payloads, or sensitive provider credentials in relational rows. Define deletion and retention for each sensitive data category.

## 6. API and Webhook Surface

Start with versioned JSON routes. Exact paths may be refined during implementation, but preserve these responsibilities:

- `GET /api/v1/me`: current user and business memberships.
- `GET/POST /api/v1/businesses`: list accessible businesses and create a business.
- `GET/PATCH /api/v1/businesses/:businessId`: read/update business settings.
- `GET/POST /api/v1/businesses/:businessId/agents`: manage agents.
- `GET /api/v1/businesses/:businessId/calls`: paginated, filterable call history.
- `GET /api/v1/businesses/:businessId/calls/:callId`: call details and recording state.
- `POST /api/v1/businesses/:businessId/calls`: request an outbound call; validate authorization, destination, policy, and rate limits.
- `POST /api/v1/businesses/:businessId/calls/:callId/playback`: authorize access and return a short-lived playback URL or a streamed response.
- `DELETE /api/v1/businesses/:businessId/recordings/:recordingId`: request authorized deletion and record the result.
- `POST /api/v1/webhooks/telephony/:provider`: validate signature, record idempotency key, acknowledge quickly, and process safely.
- Provider recording callbacks and status callbacks must be signature-verified and idempotent as well.

Use consistent validation and error shapes. Paginate call history on the server. Do not return provider secrets, raw model prompts, storage credentials, or unrestricted recording references.

## 7. Web Client

Build the working product UI, not a marketing page. Initial views:

- Sign in and business selection.
- Business setup: agent configuration, phone-number status, outbound-call control, and recording policy visibility.
- Call history: newest first, with filters for date, direction, status, and agent; clear loading, empty, and error states.
- Call detail: participants, timing, outcome, agent, and recording state with an accessible audio player when authorized and available.
- Member/settings view sufficient to show current roles and basic business settings.

Use typed API clients and runtime validation at trust boundaries. Keep authorization decisions on the server. Make playback controls keyboard accessible, show progress and duration, and avoid automatically playing audio. Make phone numbers and recording status readable without relying on color alone.

## 8. Security, Privacy, and Reliability Requirements

- Require TLS outside local development; store secrets in environment/secret management, never in source control or client bundles.
- Use AWS IAM least-privilege task roles, encryption at rest for RDS and S3, private database networking, S3 Block Public Access, and CloudTrail for account-level audit. Avoid permanent access keys in workloads.
- Set AWS Budgets and alerts for AWS services and external AI/telephony providers. Apply per-business call-minute, concurrency, and estimated spend limits; provide an emergency kill switch for outbound calls and AI sessions.
- Use a maintained authentication solution. Prefer managed OIDC for production; do not invent password storage or session cryptography. Protect state-changing requests against CSRF when cookie sessions are used.
- Enforce tenant authorization in service/API code and test cross-tenant denial for every business-scoped resource type.
- Verify provider webhook signatures, reject invalid timestamps/replays where supported, limit request sizes, and avoid logging secrets or full sensitive payloads.
- Validate and normalize phone numbers. Apply per-user and per-business authorization and rate limits to outbound calls.
- Restrict CORS, security headers, request body sizes, and accepted file/media types. Use least-privilege storage credentials.
- Minimize PII in logs. Define access, retention, export, and deletion policies for recordings and call metadata.
- Make callbacks retry-safe. Use bounded retries and reconciliation for recording status; alert on stuck calls or recordings.
- Document operational kill switches for outbound calling, AI call handling, and recording.
- Before production, obtain legal review for recording disclosure/consent, AI disclosure, telemarketing, privacy, retention, and data residency in each supported region.

## 9. Implementation Phases and Gates

Each phase should end with working tests and a short update to this plan if a decision changes. Do not begin the next phase while its gate is failing.

### Phase 0: Repository foundation

- Inspect repository state and existing instructions before changing files.
- Establish the .NET solution and API project, frontend package structure, TypeScript configuration, formatting/linting, validated .NET configuration/options, local development documentation, and Terraform layout for AWS.
- Create a cost-bounded AWS development environment with budgets/alerts, private data storage, and a documented teardown procedure. Keep live calling and paid AI components disabled by default.
- Add CI for install, lint, typecheck, and tests.
- Gate: a clean checkout can restore/build/test the .NET solution, install/build/check the frontend, and run Terraform format/validation; no secrets are committed and the AWS budget alarm is active before deployment.

### Phase 1: Domain and API foundation

- Create the ASP.NET Core API, EF Core schema/migrations, health endpoint, authentication integration boundary, business/membership authorization, and validation/error conventions using Problem Details for API errors.
- Add xUnit API tests, including `WebApplicationFactory` integration coverage for membership permissions and cross-business denial.
- Gate: an authenticated user can create/select a business and cannot read another business's data.

### Phase 2: Web client foundation

- Create the React + TypeScript + Vite app, typed API layer, sign-in/business selection, setup shell, and call-history states using mocked or local API data only where necessary.
- Gate: production build, typecheck, and key browser workflow tests pass; no provider credentials are in the client.

### Phase 3: Telephony and call lifecycle

- Implement the telephony adapter, number configuration workflow, bidirectional media-stream connection, signed webhook handling, outbound-call request, inbound call routing, persisted lifecycle, idempotency, and local/test provider stubs.
- Gate: automated tests cover valid/invalid signatures, duplicate/out-of-order callbacks, WebSocket disconnect/reconnect, terminal states, inbound call association, and outbound authorization/rate limits.

### Phase 4: AI voice conversation

- Implement our own .NET call-session orchestration over separate streaming STT, text LLM, and streaming TTS adapters. Add agent configuration, greeting, voice activity/turn detection, interruption handling, bounded context, timeout/failure handling, and escalation/end-call behavior.
- Add recorded or simulated conversation tests that do not require live paid calls. Add a curated evaluation set for instruction following, correct business facts, refusal/escalation behavior, barge-in, call completion, latency, and cost per call-minute.
- Gate: repeatable test calls complete; component outages and model timeouts do not leave calls indefinitely active; end-to-end latency, component usage, and estimated cost per connected minute are measured and documented.

### Phase 5: Recording and playback

- Finalize and document the first supported recording policy with legal/product input. Implement consent/disclosure flow, S3 storage adapter, provider recording import/callbacks, retention metadata, authenticated short-lived playback, audit event, and deletion path.
- Add tests for recording disabled, consent declined, processing delay/failure, expired/deleted recording, playback authorization, and cross-business denial.
- Gate: authorized users can play a completed recording; unauthorized users cannot obtain playback access; deletion and retention behavior are demonstrable.

### Phase 6: Product workflow and hardening

- Complete call history filters/detail, errors/empty/loading states, accessibility checks, AWS dashboards/logging, backup/recovery notes, abuse controls, usage/cost reporting, and deployment documentation. Document pilot topology versus the multi-AZ/scale-out production topology and its cost implications.
- Run security review, dependency/license review, migration test, end-to-end staging test, and legal/privacy review for launch regions.
- Gate: all release criteria below pass in a staging environment with test numbers and synthetic/non-sensitive data.

## 10. Testing Strategy

- Unit tests: state transitions, policy decisions, phone-number validation, tenant authorization, webhook normalization, and idempotency.
- Integration tests: API/database behavior, migrations, provider adapter contracts, signed webhooks, recording access, and deletion.
- Frontend tests: sign-in/business selection, call list filters, detail states, and accessible audio controls.
- End-to-end tests: configure agent, simulate or place a test call, process call/recording callbacks, and play the recording as an authorized member.
- Contract tests: maintain fixtures for provider callbacks and test adapters against the same internal interface.
- Usage tests: duplicate component callbacks do not double-count; provider/model units reconcile to per-call totals; per-business budgets and spend limits trigger correctly.
- Security tests: cross-tenant ID substitution, unauthorized playback, malformed/replayed webhook, outbound abuse limits, and secret/log leakage checks.
- Live provider smoke tests must be opt-in, use dedicated test numbers/accounts, have cost limits, and never run by default in CI.

## 11. Release Acceptance Criteria

The MVP is ready for a controlled pilot when:

- A business owner can configure an agent and connect an authorized phone number.
- Inbound and authorized outbound calls reach the configured agent and produce accurate, persisted call outcomes.
- The agent can handle normal turns, end a call, and follow a tested escalation/failure path.
- Recording follows the configured consent/disclosure policy; the state is visible in the call record.
- An authorized business member can locate and play an available recording without exposing a permanent public URL.
- Cross-business reads and playback are denied and covered by automated tests.
- Duplicate callbacks do not create duplicate calls/recordings or corrupt final state.
- Retention and deletion have documented, tested behavior; logs avoid unnecessary sensitive data.
- Per-call and per-business usage is attributable; measured variable cost and proposed customer price demonstrate the approved gross-margin target before paid pilot billing.
- CI, staging smoke tests, monitoring/alerts, rollback instructions, and launch-region legal review are complete.

## 12. Agent Execution Rules

AI agents implementing this project should:

1. Read this plan and all repository-specific instructions before editing.
2. Inspect the current workspace and preserve user changes; do not assume the repository is still empty.
3. Implement one phase or a clearly bounded task at a time. State the phase gate and acceptance criteria being addressed.
4. Prefer small changes that can be tested locally. Add or update tests alongside behavior changes.
5. Keep provider-specific code behind adapters and keep authorization decisions server-side.
6. Build the core voice orchestration ourselves; do not substitute a bundled voice-agent service without documenting the cost, latency, and margin tradeoff and obtaining approval.
7. Never enable recording, outbound calling, or live paid provider calls by default in local development or CI.
8. Never commit secrets, real customer recordings, or real phone numbers in fixtures.
9. Run focused tests after each change, then required repository checks before reporting completion. Report commands run, results, and remaining gaps honestly.
10. If a legal, product, or provider choice blocks safe implementation, document the decision needed and implement only the non-blocked work; do not silently guess.
11. Update this plan when implementation changes a material assumption, API contract, data policy, or release gate.

## 13. Open Decisions Before Production

- Which launch countries/regions and corresponding recording/AI disclosure policies are supported?
- Which identity provider and business onboarding flow will be used?
- Which component providers/models for streaming STT, text LLM, and streaming TTS meet latency, quality, cost, data-use, and residency requirements?
- Which AWS region(s) meet launch-region latency, privacy, and data residency requirements?
- What billable usage definition, plan limits, target gross margin, and customer pricing model will be used after the pilot?
- What measured usage level would justify self-hosting any AI component instead of using its API?
- What are the recording retention defaults, deletion SLA, and customer export requirements?
- What are the supported call hours, languages, human handoff options, and emergency escalation rules?
- What service limits, pricing, support commitments, and incident response process will apply to pilot businesses?

These decisions may be made incrementally for development, but production launch must resolve the recording, privacy, data handling, and operational decisions for each supported region.