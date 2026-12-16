<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://ssojet.com/images/logo-white.png">
    <source media="(prefers-color-scheme: light)" srcset="https://ssojet.com/images/logo-black.png">
    <img alt="SSOJet" src="https://ssojet.com/images/logo-black.png" width="220">
  </picture>

# @ssojet/nuxt

**SSOJet login for Nuxt 3 and 4**

Add enterprise SSO (OpenID Connect) to a Nuxt app: server routes, composables, components and route middleware.

<p>
  <a href="https://www.npmjs.com/package/@ssojet/nuxt"><img src="https://img.shields.io/npm/v/%40ssojet%2Fnuxt" alt="Release"></a>
  <a href="https://www.npmjs.com/package/@ssojet/nuxt"><img src="https://img.shields.io/npm/dm/%40ssojet%2Fnuxt" alt="Downloads"></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
</p>

<a href="https://ssojet.com/docs">Documentation</a> -
<a href="#features">Features</a> -
<a href="#quick-start">Getting Started</a> -
<a href="#api-reference">API Reference</a> -
<a href="#reporting-issues">Feedback</a>
</div>

---

`@ssojet/nuxt` is a thin Nuxt module over
[`@ssojet/server-js`](https://github.com/ssojet/ssojet-server-js), the SSOJet
OpenID Connect engine. The login runs on the Nitro server; the browser only ever
sees an encrypted cookie and the user's profile.

## Features

- The four standard routes: `GET /auth/login`, `GET /auth/callback`, `POST /auth/logout`, `GET /auth/session`
- Authorization code flow with PKCE (S256), `state` and `nonce`, ID token verification (all in server-js)
- Encrypted `HttpOnly` cookie session, rendered during SSR. No token ever reaches the browser or the payload
- `useSSOJet()` and `useUser()` composables, `<SignInButton>` and `<SignOutButton>`, `ssojet-auth` route middleware
- `requireSSOJetUser(event)`, `getSSOJetAccessToken(event)` and friends, auto-imported in server routes
- CSRF-protected logout, open-redirect-safe `returnTo`, and a server that refuses to start misconfigured

## Requirements

- Nuxt 3.13+ or Nuxt 4 (Nitro 2, the default)
- Node.js 20.19+
- An SSOJet application (OIDC) with `${APP_BASE_URL}/auth/callback` registered as a redirect URI

## Quick Start

### 1. Install

```bash
npx nuxi module add @ssojet/nuxt
# or: npm install @ssojet/nuxt, then add it to `modules`
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@ssojet/nuxt'],
})
```

### 2. Configure

```bash
# .env
SSOJET_DOMAIN=your-tenant.auth.ssojet.com
SSOJET_CLIENT_ID=...
SSOJET_CLIENT_SECRET=...
APP_BASE_URL=http://localhost:3000
# At least 32 characters. Generate one with: openssl rand -base64 32
SSOJET_SESSION_ENCRYPTION_KEY=...
```

The names are the same as in every other SSOJet server SDK. If anything is missing,
the server stops at startup with `Missing SSOJet configuration: <names>`.

### 3. Use it

```vue
<!-- app/pages/index.vue -->
<script setup lang="ts">
const { user, loggedIn } = useSSOJet()
</script>

<template>
  <p v-if="loggedIn">Hello {{ user?.name }} <SignOutButton /></p>
  <SignInButton v-else return-to="/dashboard" />
</template>
```

```vue
<!-- app/pages/dashboard.vue -->
<script setup lang="ts">
definePageMeta({ middleware: 'ssojet-auth' })
const user = useUser()
</script>
```

```ts
// server/api/me.get.ts
export default defineEventHandler(async (event) => {
  const user = await requireSSOJetUser(event) // 401 when signed out
  return { email: user.email }
})
```

## How it works

```
Browser -> /auth/login -> SSOJet (your IdP) -> /auth/callback -> encrypted cookie -> your pages
```

1. `GET /auth/login?returnTo=/x` stores a short-lived encrypted transaction cookie (state, nonce, PKCE verifier) and redirects to SSOJet.
2. SSOJet redirects to `/auth/callback`. The state is checked, the code exchanged, the ID token verified (signature, issuer, audience, expiry, nonce), and the session sealed into an `HttpOnly` cookie.
3. During SSR a plugin reads `/auth/session` with the request's cookies, so pages render signed in. The result (never a token) is in the payload.
4. `<SignOutButton>` posts a form with a CSRF token to `/auth/logout`, which clears the cookies and redirects.

## API Reference

### Composables (auto-imported)

| Export | Description |
|---|---|
| `useSSOJet()` | `{ session, user, loggedIn, csrfToken, fetch(), login(options?), logout(options?) }` |
| `useUser()` | The signed-in user (`{ sub, email, name, claims }`) or `null`, as a computed ref |

`login({ returnTo?, connectionId?, loginHint?, params? })` navigates to `/auth/login`.
`logout({ returnTo? })` submits the sign-out form (browser only). `fetch()` asks the server again.

### Components (auto-imported)

| Component | Renders | Props |
|---|---|---|
| `<SignInButton>` | `<a href="/auth/login?...">` | `returnTo` (default: current page), `connectionId`, `loginHint`, `params` |
| `<SignOutButton>` | `<form method="post" action="/auth/logout">` with the CSRF token and a submit button | `returnTo` (default `/`) |

Both work before hydration and without JavaScript. The default slot replaces the text
("Sign in", "Sign out"). Attributes such as `class` go on the link or on the button.
Set `ssojet.componentPrefix` to rename them, e.g. `'SSOJet'` gives `<SSOJetSignInButton>`.

### Route middleware

`definePageMeta({ middleware: 'ssojet-auth' })` sends signed-out visitors to SSOJet and
back to the page they asked for. It protects the page, not your data: check the user in
every server route too.

### Server utilities (auto-imported in `server/`)

| Export | Description |
|---|---|
| `getSSOJetUser(event)` | Verified ID-token claims, or `null` |
| `requireSSOJetUser(event)` | Claims, or throws a 401 error |
| `getSSOJetSession(event)` | Full session or `null`. Contains tokens: keep it on the server |
| `getSSOJetAccessToken(event)` | A valid access token, refreshed when it is about to expire (the new cookie is set on the response). 401 when signed out |
| `claimEquals(user, claim, value)` | True when the claim equals the value |
| `claimIncludes(user, claim, ...values)` | True when an array (or space-separated) claim has every value |

### Routes

| Route | Description |
|---|---|
| `GET /auth/login` | Starts a login. Query: `returnTo`, plus any `forwardLoginParams` |
| `GET /auth/callback` | Finishes it. Any failure answers `400 {"error":"authentication_failed"}` (500 when SSOJet is unreachable); IdP error text is never echoed |
| `POST /auth/logout` | Form fields `csrf_token` and `returnTo` (or the `x-ssojet-csrf` header). `303` to `returnTo` |
| `GET /auth/session` | Always `200` JSON, never cached, never tokens |

```json
{ "isAuthenticated": true,
  "user": { "sub": "...", "email": "...", "name": "...", "claims": {} },
  "expiresAt": 1730000000,
  "csrfToken": "..." }
```

### Options

`ssojet` in `nuxt.config.ts`. Secrets do not belong here: put them in the environment.

| Option | Environment variable | |
|---|---|---|
| `domain` | `SSOJET_DOMAIN` | Tenant host |
| `clientId` | `SSOJET_CLIENT_ID` | |
| (none) | `SSOJET_CLIENT_SECRET` | |
| `appBaseUrl` | `APP_BASE_URL` | Public origin, e.g. `https://myapp.com`. The callback is `${APP_BASE_URL}/auth/callback` |
| (none) | `SSOJET_SESSION_ENCRYPTION_KEY` | At least 32 characters |
| `issuer` | `SSOJET_ISSUER` | Only when your tokens' `iss` differs from `https://<domain>/` |
| `scope` | | Default `openid profile email offline_access` |
| `authorizationParams` | | Static parameters for every login |
| `forwardLoginParams` | | `/auth/login` query parameters copied to SSOJet. Default none |
| `sessionTtlSec`, `clockToleranceSec` | | Default one day, 60 s |
| `componentPrefix` | | Default `''` |

Every value also lives in the private runtime config `runtimeConfig.ssojet`, so the
usual Nuxt overrides work at runtime: `NUXT_SSOJET_DOMAIN`, `NUXT_SSOJET_CLIENT_SECRET`,
`NUXT_SSOJET_SESSION_ENCRYPTION_KEY`, ... For key rotation set
`NUXT_SSOJET_SESSION_SECRETS='["new-key","old-key"]'`: the first encrypts, all decrypt.

## Per-customer login

SSOJet routes a login with `connection_id` (one customer's identity provider) or
`login_hint` (the user's email; routed by domain). Allow-list them:

```ts
export default defineNuxtConfig({
  modules: ['@ssojet/nuxt'],
  ssojet: { forwardLoginParams: ['connection_id', 'login_hint'] },
})
```

```vue
<SignInButton login-hint="ada@acme.com">Continue with SSO</SignInButton>
<SignInButton connection-id="YOUR_CONNECTION_ID">Sign in with Acme</SignInButton>
```

Only list parameters you are happy for any visitor to set.

## Security notes

- Logout is a `POST` with a CSRF token: a third-party page cannot sign your users out.
  The token is an HMAC of the session's subject and login nonce under your session key,
  so it changes with every login and needs no storage. Cross-site posts are refused by
  `Origin` before the token is checked.
- Cookies are `__ssojet_session` (chunked as `__ssojet_session.N` when large) and
  `__ssojet_tx` (10 minutes), all `HttpOnly; SameSite=Lax; Path=/`, plus `Secure` on https.
- Never return `getSSOJetSession()` from an API route: it contains tokens.
- `ssojet-auth` is a navigation guard. Use `requireSSOJetUser(event)` wherever private data is read.
- The routes must live at `/auth/*` and `APP_BASE_URL` must be an origin (no `app.baseURL` prefix yet).

## Logout

SSOJet does not advertise an `end_session_endpoint` today, so `/auth/logout` clears the
cookies and redirects to `returnTo`; the SSOJet session survives. Once SSOJet adds the
endpoint, full RP-initiated logout (with `id_token_hint`) starts working with no change here.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Server exits with `Missing SSOJet configuration: ...` | Set the named environment variables |
| `Each session secret must be at least 32 characters` | Use `openssl rand -base64 32` |
| Callback returns `{"error":"authentication_failed"}` | Cookies blocked, login expired, or wrong callback URL. Check `${APP_BASE_URL}/auth/callback` is registered |
| Session cookie missing on http | Expected for `Secure`: use `http://localhost` or https, and set `APP_BASE_URL` to match |
| Logout answers 403 | The form must post `csrf_token` from `useSSOJet().csrfToken` from the same origin. Use `<SignOutButton>` |

## Related SDKs

[`@ssojet/server-js`](https://github.com/ssojet/ssojet-server-js) (core),
[`@ssojet/nextjs`](https://github.com/ssojet/ssojet-nextjs),
[`@ssojet/react-router`](https://github.com/ssojet/ssojet-react-router),
[`@ssojet/vue`](https://github.com/ssojet/ssojet-vue).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Releases are automated with release-please.

## Reporting issues

Open an issue at <https://github.com/ssojet/ssojet-nuxt/issues>. For security problems
see [SECURITY.md](./SECURITY.md) and do not file a public issue.

## License

MIT
