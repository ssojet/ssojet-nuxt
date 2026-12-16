import { defineNuxtPlugin } from '#imports'
import { useSSOJet } from '../composables/ssojet'

/**
 * Loads the session once per page load: on the server during SSR (and sent to
 * the browser in the payload), or in the browser for client-only rendering.
 */
export default defineNuxtPlugin({
  name: 'ssojet:session',
  async setup() {
    const { session, fetch } = useSSOJet()
    if (session.value === null) await fetch()
  },
})
