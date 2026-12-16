import { defineEventHandler, sendWebResponse, toWebRequest } from 'h3'
import { getClient } from '../lib/config'
import { handleAuthRequest } from '../lib/handler'
import { ssojetOptions } from '../utils/options'

/** Serves `/auth/login`, `/auth/callback`, `/auth/logout` (POST) and `/auth/session`. */
export default defineEventHandler(async (event) => {
  const options = ssojetOptions(event)
  const response = await handleAuthRequest(getClient(options), toWebRequest(event), options)
  return sendWebResponse(event, response)
})
