# mudasky

Education institution web application.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Gateway / static hosting | OpenResty (Lua) |
| Frontend | Next.js static export + React + TypeScript |
| UI | shadcn/ui + Tailwind CSS |
| Backend | Python 3.14 (FastAPI) |
| Database | PostgreSQL |
| Process supervision | supervisord (production app container) |
| Infra | Docker Compose |

## Runtime topology

Production runs only two containers:

- `app`: OpenResty + static frontend + one Uvicorn process; no Node.js runtime.
- `db`: PostgreSQL with pg_cron.

The `media` volume stores rebuildable image variants. PostgreSQL remains the source of truth for original images and metadata.

The development override keeps separate `gateway`, `frontend`, `api`, and `db` services for hot reload.

## Development

```bash
# Copy env templates and fill in your values
cp env/backend.env.example env/backend.env
cp env/gateway.env.example env/gateway.env
cp env/db.env.example env/db.env

# Start dev environment with hot reload
./scripts/dev.sh start

# Build and start the two-container production stack locally
./scripts/dev.sh --prod
```

Static frontend pages use explicit locale prefixes (`/zh`, `/en`, `/ja`, `/de`). Public dynamic content is loaded through the existing Public API in the browser, so content changes do not require a frontend rebuild.

## Testing

```bash
./scripts/test.sh all          # Run all local tests
./scripts/test.sh unit         # Backend unit tests + coverage
./scripts/test.sh vitest       # Frontend unit tests
./scripts/test.sh gateway      # Gateway integration tests
./scripts/test.sh e2e          # E2E tests (requires production containers)
./scripts/test.sh e2e:prod     # Production read-only smoke checks (no data writes)
```

Test results are saved to `test-results/<timestamp>/`, with `test-results/latest` pointing to the most recent run.

For the same isolated production-image E2E environment used by CI, run `bash scripts/ci-e2e.sh` in GitHub Actions. A local run requires the explicit opt-in `ALLOW_LOCAL_CI_E2E=1` and uses a unique Compose project and disposable volumes.

## CI/CD and data safety

- Pushing `dev` and opening pull requests targeting `dev` or `main` runs `.github/workflows/ci.yml`: unit tests, static build, production image validation, and both E2E suites in isolated containers.
- Only a `main` push associated with an already-merged pull request runs `.github/workflows/build.yml` image publishing and deployment. A direct `main` push without a matching merged PR is skipped by `verify-main-merge`; pushing `dev` never deploys.
- Before changing server containers, deployment runs `scripts/backup-db.sh`. The script creates a PostgreSQL custom-format dump under `backups/` and validates it with `pg_restore --list`; a failed dump or validation aborts deployment.
- Compose reuses `${COMPOSE_PROJECT_NAME:-mudasky}_pgdata` and `${COMPOSE_PROJECT_NAME:-mudasky}_media`. The default names match the existing `mudasky_pgdata` and `mudasky_media` volumes. Never use `docker compose down -v` for deployment.
- Automatic post-deployment checks are read-only. The full write-producing E2E suites run only against disposable CI volumes, never the production database.

## License

Copyright (c) 2026 [whw23](https://github.com/whw23). All rights reserved.

Licensed under [PolyForm Noncommercial 1.0.0](LICENSE) — free to view, study, and use for noncommercial purposes. Commercial use requires a separate license from the copyright holder.
