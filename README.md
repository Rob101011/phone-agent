# Phone Agent

Multi-tenant phone-agent product workspace. See [PLAN.md](PLAN.md) for scope, architecture, privacy requirements, and release gates.

## Current development slice

- `apps/web`: React, TypeScript, and Vite call-history interface.
- `apps/api`: ASP.NET Core minimal API targeting .NET 10 LTS.
- `docker-compose.yml`: local PostgreSQL only. Calling, AI providers, recording, and AWS resources are not enabled.

## Prerequisites

- .NET 10 SDK
- Node.js 22 or newer and npm
- Docker Engine with Docker Compose

## Run locally

The WSL PostgreSQL 19 container may already be using port 5432. Do not start the Compose database at the same time; use Compose only when port 5432 is free.

In PowerShell, set the API connection string and start the backend:

```powershell
$env:ConnectionStrings__PhoneAgent = "Host=127.0.0.1;Port=5432;Database=phone_agent;Username=phone_agent_dev;Password=local-only-change-me"
dotnet run --project apps/api/PhoneAgent.Api.csproj --urls http://localhost:5080
```

In another terminal, start the web client: `npm run dev --prefix apps/web`.

- `http://localhost:5080/health` reports process liveness.
- `http://localhost:5080/health/ready` verifies PostgreSQL connectivity and returns `503` when the database is unavailable.

The web screen currently has no API integration; it is a UI foundation. `.env.example` documents local-only placeholders and is not loaded automatically by ASP.NET Core. Never put real credentials in that file; use environment variables or a secret manager for real secrets.

## Checks

- Frontend production build: `npm run build --prefix apps/web`
- Frontend lint: `npm run lint --prefix apps/web`
- API build/test: `dotnet build apps/api/PhoneAgent.Api.csproj` and `dotnet test`

The Windows host currently needs the .NET 10 SDK to run/build the API directly. With Docker available inside WSL, the API image can be built from the repository mount with `wsl -e bash -lc 'docker build -t phone-agent-api:dev /mnt/c/workspace/phone-agent/apps/api'`.

Terraform/AWS deployment is not scaffolded yet. Before provisioning, install Terraform, confirm the NAT/network design, and configure AWS budget alerts for `eu-west-2`. Those alerts are not a hard spend cap; apply separate limits to telephony and AI providers.
