# NuktaQR

NuktaQR is an open-source, self-hostable platform for dynamic QR codes, hosted landing pages, digital business cards, scan analytics, bulk generation, and wallet passes.

- Live app: [https://qr.nzamuwe.com](https://qr.nzamuwe.com)
- Demo card: [https://qr.nzamuwe.com/p/demo](https://qr.nzamuwe.com/p/demo)

The studio can create static or dynamic codes, render print files, and serve hosted pages at `/p/[slug]`. The dashboard covers QR management, analytics, bulk print sheets, assets, contacts, custom domains, team access, API keys, and MFA.

![NuktaQR studio showing a digital business card draft, live QR preview, and print export controls](docs/screenshots/studio.png)

![Hosted NuktaQR demo card for Prince Nzamuwe with save-contact and wallet actions](docs/screenshots/demo-card.png)

![Saved NuktaQR business card pass in Google Wallet](docs/screenshots/google-wallet-pass.png)

## Tech stack

- pnpm workspaces and Turborepo
- Next.js 15 and React 19 for the web app
- Cloudflare Workers for short-link redirects
- PostgreSQL with Drizzle ORM
- S3-compatible object storage
- Docker Compose for local Postgres, Redis, RustFS, and Mailpit

## Repository layout

```
apps/
  web/              Next.js studio, dashboard, public pages, and HTTP API
  edge-redirect/    Cloudflare Worker for short-link redirects and scan ingest
packages/
  db/               Drizzle schema, database client, and seed script
  qr-engine/        QR rendering, print sheets, and scan-confidence checks
  solutions/        Solution registry and field definitions
  wallet/           Google Wallet and Apple Wallet pass helpers
  ocr/              Business card text parsing
  mcp-server/       MCP server that calls the web API
```

## Local development

You need Node.js 20 or newer, pnpm 9.15.9, and Docker with Compose.

```bash
git clone https://github.com/princenzmw/nuktaqr.git
cd nuktaqr
cp .env.example .env
```

On Windows PowerShell, copy the env file with:

```powershell
Copy-Item .env.example .env
```

If `pnpm` is missing or not 9.15.9:

```bash
corepack enable
corepack prepare pnpm@9.15.9 --activate
```

`.env.example` already uses the RustFS keys from `docker-compose.yml`. Then start the stack:

```bash
docker compose up -d
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

`packages/db` reads `DATABASE_URL` from the repo-root `.env`.

Local URLs and ports:

- Studio and dashboard: `http://localhost:3000`
- Demo page: `http://localhost:3000/p/demo`
- Edge redirect worker: `http://localhost:8787/demo`
- Postgres: `localhost:5432`
- Redis: `localhost:6379`
- RustFS API: `http://localhost:9000`
- RustFS console: `http://localhost:9001/rustfs/console/` (`rustfsadmin` / `rustfsadmin123456`)
- Mailpit SMTP: `localhost:1025`
- Mailpit UI: `http://localhost:8025`

`pnpm db:seed` creates a demo workspace, the `/p/demo` card, and this login:

- Email: `admin@nzamuwe.com`
- Password: `NuktaQR2026!`

Start the MCP server separately when you need it:

```bash
pnpm mcp:dev
```

## Tests and checks

```bash
node --test tests/*.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

## Self-hosting

NuktaQR runs as two services.

1. Web app (`apps/web`): studio, dashboard, public pages, and `/api/v1`.
2. Edge redirect worker (`apps/edge-redirect`): looks up a short-link slug, records scan metadata, and redirects to the hosted page or destination URL.

`docker-compose.yml` starts local Postgres, Redis, RustFS, and Mailpit. The Next.js app still runs with `pnpm dev` or `pnpm --filter @nuktaqr/web start` on the host.

### Docker Compose for the web app

To run the web app in Docker with the same backing services:

```bash
cp .env.example .env
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec web pnpm db:push
docker compose -f docker-compose.prod.yml exec web pnpm db:seed
```

Then open `http://localhost:3000`. Replace the placeholder secrets in `.env` before exposing the install. `NEXT_PUBLIC_*` values are baked in at image build time. Rebuild after you change the public URLs.

Stop the local `docker-compose.yml` stack first if those ports are already in use.

### Node on a server

```bash
pnpm install
pnpm build
pnpm db:push
pnpm --filter @nuktaqr/web start
```

### Vercel

The public web app at [https://qr.nzamuwe.com](https://qr.nzamuwe.com) is a Next.js deployment on Vercel. Import this repository, add the variables from `.env.production.example`, and point the project at `apps/web` if Vercel does not detect the workspace automatically. After the first deploy, run `pnpm db:push` against the production database.

### Shared production settings

Use `.env.example` for local defaults and `.env.production.example` as a production starting point. Set these groups for a hosted install:

- Public URLs: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SHORT_DOMAIN`, `NEXT_PUBLIC_ASSETS_URL`
- Database: `DATABASE_URL`
- Auth secrets: `AUTH_SECRET`, `ENCRYPTION_KEY`, `IP_HASH_SALT`
- Object storage: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`
- Email: set `RESEND_API_KEY` and `SMTP_FROM` to send through Resend. Without a Resend key, the app logs mail locally.
- Google Wallet: `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_WALLET_PRIVATE_KEY`
- Optional custom domains: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ZONE_ID`
- Optional Upstash cache and rate limiting: `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

Apple Wallet variables are present in the env templates. Live Apple passes stay off until those certificates are configured.

Deploy the worker with `pnpm --filter @nuktaqr/edge-redirect deploy`. Edit `apps/edge-redirect/wrangler.toml` so `APP_ORIGIN` points at your web app and the worker route matches your short-link hostname. The committed production block currently targets the public nzamuwe.com deployment.

The same hosting notes are in [docs/DEPLOY_NZAMUWE_ZERO_DOLLAR.md](./docs/DEPLOY_NZAMUWE_ZERO_DOLLAR.md).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup, checks, and pull request guidelines. Issues labeled `good first issue` or `help wanted` are a good place to start.

Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](./SECURITY.md).

## License

NuktaQR is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](./LICENSE).
