# Agent Guidance

Read [PLAN.md](PLAN.md) before implementing tasks. Treat its product requirements, privacy requirements, open decisions, and release gates as authoritative. Update its implementation-progress section when a meaningful milestone is completed or a constraint changes.

## Stack and ownership

- Web: `apps/web` uses React, TypeScript, Vite, Oxlint, and npm.
- Backend: `apps/api` uses ASP.NET Core minimal APIs and targets .NET 10.
- Persistence: PostgreSQL 19 with EF Core/Npgsql. Keep schema and migration edits under one named owner; coordinate contract changes before parallel work.
- AWS is the target hosting platform in `eu-west-2`, but no AWS infrastructure is provisioned yet.
- The voice orchestration is product-owned .NET code. Keep STT, LLM, TTS, telephony, and recording integrations behind interfaces; do not enable paid calls by default.

## Local environment facts

- The WSL Docker daemon hosts the active `postgres:latest` container, PostgreSQL 19.0, published on port 5432. Windows can reach it at `127.0.0.1:5432`.
- Use `wsl -e bash -lc 'docker ...'` from PowerShell to inspect/manage this daemon. The Windows Docker CLI is not connected to it.
- The migrated `booking` database is pre-existing data. Do not use it for this application or delete it.
- The old container `postgres-9.5-backup-20261230` and volume `postgres_postgres-data` are retained as rollback resources. Do not remove them without explicit user approval.
- The PostgreSQL 9.5 logical backup is `/tmp/phone-agent-postgres-9.5-backup-20261230.sql.gz` inside WSL.
- Do not run `docker compose up` while the WSL PostgreSQL container is bound to port 5432; the Compose service would conflict. `docker compose config` is safe and does not start containers.
- The Windows host has .NET SDK 10.0.405 installed; `dotnet build apps/api/PhoneAgent.Api.csproj` succeeds. Terraform and AWS CLI are not installed.
- The API expects `ConnectionStrings__PhoneAgent`; local dev uses the `phone_agent` database and `phone_agent_dev` role documented in `.env.example`. `.env` files are ignored and are not loaded automatically by ASP.NET Core.
- As of 2026-12-30, the API can be run on `http://127.0.0.1:5080` and `/health/ready` has been verified as connected. Recheck the process/port before assuming it is still running.
- There is currently no Git repository initialized in this workspace.

## Safety and validation

- Use an isolated `phone_agent` database and a least-privilege application role. Keep database credentials in ignored local configuration; never commit real secrets.
- Preserve existing user data and local changes. Avoid destructive database, container, volume, or AWS operations without a verified backup and explicit authorization.
- Keep recordings disabled until the plan's consent, jurisdiction, retention, and deletion gates are resolved.
- Frontend checks: `npm run lint --prefix apps/web` and `npm run build --prefix apps/web`.
- Compose syntax check: `docker compose config`.
- API checks: `dotnet build apps/api/PhoneAgent.Api.csproj`; run with `ConnectionStrings__PhoneAgent` set and verify `/health/ready`. Use the API Dockerfile with WSL Docker if a future environment lacks the .NET 10 SDK.