import type { H3Event } from 'h3'
import { useRuntimeConfig } from '#imports'
import type { SSOJetOptions } from '../lib/types'

type RuntimeSSOJet = Partial<{
  domain: string
  clientId: string
  clientSecret: string
  appBaseUrl: string
  issuer: string
  sessionEncryptionKey: string
  sessionSecrets: string[] | string
  scope: string
  authorizationParams: Record<string, string>
  forwardLoginParams: string[]
  clockToleranceSec: number | null
  sessionTtlSec: number | null
}>

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

function secretsFrom(rc: RuntimeSSOJet): string[] | undefined {
  const list = Array.isArray(rc.sessionSecrets)
    ? rc.sessionSecrets
    : typeof rc.sessionSecrets === 'string'
      ? [rc.sessionSecrets]
      : []
  const clean = list.filter((s): s is string => str(s) !== undefined)
  if (clean.length > 0) return clean
  const one = str(rc.sessionEncryptionKey)
  return one === undefined ? undefined : [one]
}

/**
 * The SSOJet options for this request: `runtimeConfig.ssojet` (which Nuxt
 * lets you override with `NUXT_SSOJET_*` variables). Anything left empty is
 * read from the `SSOJET_*` / `APP_BASE_URL` environment variables by the
 * config resolver.
 */
export function ssojetOptions(event?: H3Event): SSOJetOptions {
  const rc =
    ((event ? useRuntimeConfig(event) : useRuntimeConfig()) as { ssojet?: RuntimeSSOJet }).ssojet ??
    {}
  const out: SSOJetOptions = {}
  const domain = str(rc.domain)
  const clientId = str(rc.clientId)
  const clientSecret = str(rc.clientSecret)
  const appBaseUrl = str(rc.appBaseUrl)
  const issuer = str(rc.issuer)
  const scope = str(rc.scope)
  const sessionSecrets = secretsFrom(rc)
  if (domain) out.domain = domain
  if (clientId) out.clientId = clientId
  if (clientSecret) out.clientSecret = clientSecret
  if (appBaseUrl) out.appBaseUrl = appBaseUrl
  if (issuer) out.issuer = issuer
  if (scope) out.scope = scope
  if (sessionSecrets) out.sessionSecrets = sessionSecrets
  if (rc.authorizationParams && Object.keys(rc.authorizationParams).length > 0) {
    out.authorizationParams = rc.authorizationParams
  }
  if (Array.isArray(rc.forwardLoginParams) && rc.forwardLoginParams.length > 0) {
    out.forwardLoginParams = rc.forwardLoginParams
  }
  if (typeof rc.clockToleranceSec === 'number') out.clockToleranceSec = rc.clockToleranceSec
  if (typeof rc.sessionTtlSec === 'number') out.sessionTtlSec = rc.sessionTtlSec
  return out
}
