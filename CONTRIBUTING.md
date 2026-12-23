# Contributing to NuktaQR

Thanks for helping. This repo is a pnpm workspace. Keep changes focused, and run the checks below before you open a pull request.

Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](./SECURITY.md). Do not file vulnerabilities as public GitHub issues.

## Local setup

You need:

- Node.js 20 or newer
- pnpm 9.15.9
- Docker with Compose

```bash
git clone https://github.com/princenzmw/nuktaqr.git
cd nuktaqr
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

On Windows PowerShell, copy the env file with `Copy-Item .env.example .env`.

Enable the pinned pnpm version with Corepack if needed:

```bash
corepack enable
corepack prepare pnpm@9.15.9 --activate
```

The studio runs at `http://localhost:3000`. The seeded demo card is at `http://localhost:3000/p/demo`. Login details are in the README.

## Checks

Run these from the repo root:

```bash
node --test tests/*.test.mjs
pnpm typecheck
pnpm lint
pnpm build
```

CI currently runs the Node test suite. Pull requests should still pass typecheck, lint, and build locally.

## Picking an issue

Look for issues labeled [`good first issue`](https://github.com/princenzmw/nuktaqr/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/princenzmw/nuktaqr/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22).

If you want to work on something that is not filed yet, open an issue first and wait for a reply before starting a large change.

## Branches and pull requests

1. Fork the repo, or create a branch from `main`.
2. Use a short branch name that describes the change, such as `fix-wallet-save-link`.
3. Keep the pull request limited to one problem.
4. Fill in the pull request template, including the commands you ran.
5. Do not commit `.env`, private keys, or production credentials.

Maintainers merge to `main`. Do not force-push to `main`.

## Code style

- Match the surrounding TypeScript and React style. Prefer existing helpers over new abstractions.
- Keep public API routes and wallet response shapes compatible unless the pull request is explicitly about a contract change.
- Write comments only when the code cannot carry the reason on its own.
- Keep docs accurate. If you change setup, ports, or environment variables, update `README.md` and `.env.example` in the same pull request.
- Do not add drive-by refactors, formatting-only churn, or unrelated dependency bumps.

## License

By contributing, you agree that your work is licensed under the GNU Affero General Public License v3.0. See [LICENSE](./LICENSE).
