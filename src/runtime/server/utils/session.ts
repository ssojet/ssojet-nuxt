import type { SessionData, UserClaims } from '@ssojet/server-js'
import { TokenError } from '@ssojet/server-js'
import { appendResponseHeader, createError, getRequestHeader, type H3Event } from 'h3'
import { getClient } from '../lib/config'
import { accessTokenFor, sessionFromRequest } from '../lib/handler'
import { ssojetOptions } from './options'

const CONTEXT_KEY = '__ssojetSession'

function clientFor(event: H3Event) {
  return getClient(ssojetOptions(event))
}

function cookieOnlyRequest(event: H3Event): Request {
  // Only the Cookie header is read, so the body is never consumed.
  const headers = new Headers()
  const cookie = getRequestHeader(event, 'cookie')
  if (cookie) headers.set('cookie', cookie)
  return new Request('http://localhost/', { headers })
}

/**
 * The decrypted session for this request, or null. It contains tokens: keep
 * it on the server. Use `getSSOJetUser()` for anything that reaches the page.
 */
export function getSSOJetSession(event: H3Event): Promise<SessionData | null> {
  const ctx = event.context as Record<string, unknown>
  const cached = ctx[CONTEXT_KEY] as Promise<SessionData | null> | undefined
  if (cached) return cached
  const pending = sessionFromRequest(clientFor(event), cookieOnlyRequest(event))
  ctx[CONTEXT_KEY] = pending
  return pending
}

/** The verified ID-token claims of the signed-in user, or null. */
export async function getSSOJetUser(event: H3Event): Promise<UserClaims | null> {
  return (await getSSOJetSession(event))?.user ?? null
}

/** The signed-in user's claims, or a 401 error. Use it in every API route that reads private data. */
export async function requireSSOJetUser(event: H3Event): Promise<UserClaims> {
  const user = await getSSOJetUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  return user
}

/**
 * A valid access token for the signed-in user. An expiring token is
 * refreshed and the session cookie rewritten on this response. Throws a 401
 * error when there is no session.
 */
export async function getSSOJetAccessToken(event: H3Event): Promise<string> {
  let result: Awaited<ReturnType<typeof accessTokenFor>>
  try {
    result = await accessTokenFor(clientFor(event), cookieOnlyRequest(event))
  } catch (cause) {
    if (cause instanceof TokenError) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized', cause })
    }
    throw cause
  }
  if (!result) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  for (const cookie of result.setCookies) appendResponseHeader(event, 'set-cookie', cookie)
  if (result.setCookies.length > 0) delete (event.context as Record<string, unknown>)[CONTEXT_KEY]
  return result.accessToken
}
