# Self-hosting NuktaQR

NuktaQR runs as two services: the Next.js app in `apps/web` and the Cloudflare Worker in `apps/edge-redirect`.

The public install uses these hostnames:

- Web app: `https://qr.nzamuwe.com`
- Short links: `https://q.nzamuwe.com`
- Assets: `https://assets.nzamuwe.com`

Replace those hostnames for your own install.

## Web app

```bash
pnpm build
pnpm --filter @nuktaqr/web start
```

Copy `.env.production.example` and set the values for your host. At minimum, set:

- `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SHORT_DOMAIN`, `NEXT_PUBLIC_ASSETS_URL`
- `DATABASE_URL`
- `AUTH_SECRET`, `ENCRYPTION_KEY`, `IP_HASH_SALT`
- S3-compatible storage: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`

Then run `pnpm db:push` and, if you want the demo card, `pnpm db:seed`.

## Edge redirect worker

The worker looks up a short-link slug, records scan metadata, and redirects to the hosted page or destination URL.

```bash
pnpm --filter @nuktaqr/edge-redirect deploy
```

Edit `apps/edge-redirect/wrangler.toml` so `APP_ORIGIN` points at your web app and the production route matches your short-link hostname. The committed production block currently targets `q.nzamuwe.com` and `https://qr.nzamuwe.com`.

The production worker also runs a cron trigger every 3 days that requests `/api/v1/health`.

## Optional services

- Email: set `RESEND_API_KEY` and `SMTP_FROM` to send through Resend. Without a Resend key, the app logs mail locally.
- Google Wallet: set `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_WALLET_PRIVATE_KEY`.
- Custom domains: set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ZONE_ID`.
- Cache and rate limiting: set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- Apple Wallet: the env templates include the certificate variables. Live Apple passes stay off until those certificates are configured.
