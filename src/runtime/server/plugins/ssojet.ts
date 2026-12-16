import { defineNitroPlugin } from '#imports'
import { getClient } from '../lib/config'
import { ssojetOptions } from '../utils/options'

/**
 * Fail fast: a missing or weak SSOJet configuration stops the server at
 * startup with a message naming what is missing, instead of failing on the
 * first login. Skipped while prerendering, where no login can happen.
 */
export default defineNitroPlugin(() => {
  if (import.meta.prerender) return
  getClient(ssojetOptions())
})
