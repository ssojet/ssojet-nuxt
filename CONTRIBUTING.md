# Contributing

Thanks for helping. This is a single-package repo (the root is the module).

## Setup

Requirements: Node.js 20.19 or newer and pnpm 10.24.0 (`corepack enable` picks it up from `packageManager`).

```bash
pnpm install --frozen-lockfile
pnpm dev:prepare    # stub build + playground types
pnpm check          # biome lint + format check
pnpm typecheck      # playground types, then vue-tsc / tsc
pnpm test:coverage  # unit tests + flow tests against a built Nuxt app
pnpm build
pnpm check:package
```

Run all of these before opening a pull request. CI runs them on Node 20, 22 and 24.

`pnpm dev` starts the playground. Copy `playground/.env.example` to `playground/.env` and
fill it in with a development SSOJet application.

## Layout

| Path | What |
|---|---|
| `src/module.ts` | The Nuxt module: runtime config, routes, auto-imports, components |
| `src/runtime/server/lib/` | Framework-free core: config, cookies, CSRF, `returnTo`, the `/auth/*` handler |
| `src/runtime/server/` | Nitro glue: the route, the startup check, `getSSOJetUser()` and friends |
| `src/runtime/app/` | `useSSOJet()`, `useUser()`, the `ssojet-auth` middleware, the buttons |
| `test/support/` | Mock OIDC provider (in-process HTTP server) and a tiny cookie-jar browser |
| `test/fixtures/basic/` | The Nuxt app the flow tests build and run |

## Rules

- Changes go through pull requests against `main`.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commits and for the PR title (a workflow checks it): `feat:` (minor), `fix:` (patch), and `docs:`, `test:`, `chore:`, `ci:` (no release).
- Login logic lives in `@ssojet/server-js`. This module only adapts it to Nuxt. Do not copy it here.
- Never weaken the `returnTo` open-redirect guard or the logout CSRF check, and never return tokens from `/auth/session`.
- Tests never touch the network: the mock provider stands in for SSOJet.
- Add tests for every behaviour change. Coverage thresholds are enforced.
- Do not commit secrets.

## Releases

release-please opens a Release PR from the commit history. Merging it tags the release and publishes to npm with provenance. Never publish from a laptop.
