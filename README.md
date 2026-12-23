# NuktaQR

NuktaQR is an open-source, self-hostable platform for dynamic QR codes, hosted landing pages, digital business cards, scan analytics, bulk generation, and wallet passes.

- Live app: [https://qr.nzamuwe.com](https://qr.nzamuwe.com)
- Demo card: [https://qr.nzamuwe.com/p/demo](https://qr.nzamuwe.com/p/demo)

The studio can create static or dynamic codes, render print files, and serve hosted pages at `/p/[slug]`. The dashboard covers QR management, analytics, bulk print sheets, assets, contacts, custom domains, team access, API keys, and MFA.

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

You need Node.js 20 or newer, pnpm 9, and Docker with Compose.

```bash
git clone https://github.com/princenzmw/nuktaqr.git
cd nuktaqr
cp .env.example .env
```

On Windows PowerShell, copy the env file with:

```powershell
Copy-Item .env.example .env
```

`docker-compose.yml` starts RustFS for local object storage. After copying `.env.example`, set the S3 keys to the Compose values:

```
S3_ACCESS_KEY_ID=rustfsadmin
S3_SECRET_ACCESS_KEY=rustfsadmin123456
```

Then start the stack:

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
- RustFS console: `http://localhost:9001` (`rustfsadmin` / `rustfsadmin123456`)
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

1. Web app (`apps/web`): studio, dashboard, public pages, and `/api/v1`. Build with `pnpm build`, then start with `pnpm --filter @nuktaqr/web start`.
2. Edge redirect worker (`apps/edge-redirect`): looks up a short-link slug, records scan metadata, and redirects to the hosted page or destination URL. Deploy with `pnpm --filter @nuktaqr/edge-redirect deploy`.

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

Edit `apps/edge-redirect/wrangler.toml` so `APP_ORIGIN` points at your web app and the worker route matches your short-link hostname. The committed production block currently targets the public nzamuwe.com deployment.

## License

NuktaQR is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](./LICENSE).
