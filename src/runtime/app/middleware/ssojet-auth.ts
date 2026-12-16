import { defineNuxtRouteMiddleware, navigateTo } from '#imports'
import { useSSOJet } from '../composables/ssojet'
import { loginUrl } from '../utils/url'

/**
 * `definePageMeta({ middleware: 'ssojet-auth' })`: signed-out visitors are
 * sent to SSOJet and brought back to this page. Protect the data too: call
 * `requireSSOJetUser(event)` in every server route that reads private data.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { session, loggedIn, fetch } = useSSOJet()
  // The initial navigation can run before the session plugin has finished.
  if (session.value === null) await fetch()
  if (loggedIn.value) return
  return navigateTo(loginUrl({ returnTo: to.fullPath }), { external: true })
})
