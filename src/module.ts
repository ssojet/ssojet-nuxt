import {
  addComponent,
  addImports,
  addPlugin,
  addRouteMiddleware,
  addServerHandler,
  addServerImports,
  addServerPlugin,
  createResolver,
  defineNuxtModule,
} from '@nuxt/kit'
import { defu } from 'defu'
import { AUTH_PATHS } from './runtime/server/lib/paths'

export type {
  SessionResponse,
  SessionUser,
  SSOJetOptions,
} from './runtime/server/lib/types'

/**
 * `ssojet` in `nuxt.config.ts`. Everything is optional and nothing here should
 * be a secret: the client secret and session key belong in the environment
 * (`SSOJET_CLIENT_SECRET`, `SSOJET_SESSION_ENCRYPTION_KEY`, or the Nuxt
 * runtime-config variables `NUXT_SSOJET_CLIENT_SECRET`,
 * `NUXT_SSOJET_SESSION_ENCRYPTION_KEY`).
 */
export interface ModuleOptions {
  /** Tenant host, e.g. "acme.auth.ssojet.com". Default: `SSOJET_DOMAIN`. */
  domain?: string
  /** Default: `SSOJET_CLIENT_ID`. */
  clientId?: string
  /** Public origin of the app, e.g. "https://myapp.com". Default: `APP_BASE_URL`. */
  appBaseUrl?: string
  /** The exact `iss` of your tokens. Leave unset unless SSOJet told you otherwise. */
  issuer?: string
  /** Default: "openid profile email offline_access". */
  scope?: string
  /** Static authorization parameters merged into every login request. */
  authorizationParams?: Record<string, string>
  /** `/auth/login` query parameters forwarded to SSOJet. Default none, e.g. `['connection_id', 'login_hint']`. */
  forwardLoginParams?: string[]
  clockToleranceSec?: number
  /** Session cookie lifetime in seconds. Default one day. */
  sessionTtlSec?: number
  /** Prefix for the component names. Default "" (`<SignInButton>`, `<SignOutButton>`). */
  componentPrefix?: string
}

/** The private runtime config the module reads, under `runtimeConfig.ssojet`. */
export interface SSOJetRuntimeConfig {
  domain: string
  clientId: string
  clientSecret: string
  appBaseUrl: string
  issuer: string
  /** One key. `sessionSecrets` wins when it is set. */
  sessionEncryptionKey: string
  /** Several keys for rotation: the first encrypts, all decrypt. */
  sessionSecrets: string[]
  scope: string
  authorizationParams: Record<string, string>
  forwardLoginParams: string[]
  clockToleranceSec: number | null
  sessionTtlSec: number | null
}

declare module '@nuxt/schema' {
  interface RuntimeConfig {
    ssojet: SSOJetRuntimeConfig
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@ssojet/nuxt',
    configKey: 'ssojet',
    compatibility: { nuxt: '>=3.13.0' },
  },
  defaults: {
    componentPrefix: '',
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    // Private (server-only) runtime config. Empty strings fall back to the
    // SSOJET_* environment variables at runtime; NUXT_SSOJET_* overrides work too.
    const defaults: SSOJetRuntimeConfig = {
      domain: options.domain ?? '',
      clientId: options.clientId ?? '',
      clientSecret: '',
      appBaseUrl: options.appBaseUrl ?? '',
      issuer: options.issuer ?? '',
      sessionEncryptionKey: '',
      sessionSecrets: [],
      scope: options.scope ?? '',
      authorizationParams: options.authorizationParams ?? {},
      forwardLoginParams: options.forwardLoginParams ?? [],
      clockToleranceSec: options.clockToleranceSec ?? null,
      sessionTtlSec: options.sessionTtlSec ?? null,
    }
    nuxt.options.runtimeConfig.ssojet = defu(
      nuxt.options.runtimeConfig.ssojet as Partial<SSOJetRuntimeConfig> | undefined,
      defaults,
    ) as SSOJetRuntimeConfig

    // Server: the four routes, the helpers and the startup configuration check.
    for (const route of AUTH_PATHS) {
      addServerHandler({ route, handler: resolver.resolve('./runtime/server/routes/auth') })
    }
    addServerPlugin(resolver.resolve('./runtime/server/plugins/ssojet'))
    addServerImports(
      ['getSSOJetSession', 'getSSOJetUser', 'requireSSOJetUser', 'getSSOJetAccessToken'].map(
        (name) => ({ name, from: resolver.resolve('./runtime/server/utils/session') }),
      ),
    )
    addServerImports(
      ['claimEquals', 'claimIncludes'].map((name) => ({
        name,
        from: resolver.resolve('./runtime/server/lib/claims'),
      })),
    )

    // App: session state, composables, middleware and components.
    addPlugin(resolver.resolve('./runtime/app/plugins/session'))
    addImports(
      ['useSSOJet', 'useUser'].map((name) => ({
        name,
        from: resolver.resolve('./runtime/app/composables/ssojet'),
      })),
    )
    addRouteMiddleware({
      name: 'ssojet-auth',
      path: resolver.resolve('./runtime/app/middleware/ssojet-auth'),
    })
    const prefix = options.componentPrefix ?? ''
    for (const name of ['SignInButton', 'SignOutButton']) {
      addComponent({
        name: `${prefix}${name}`,
        export: name,
        filePath: resolver.resolve('./runtime/app/components/buttons'),
      })
    }
  },
})
