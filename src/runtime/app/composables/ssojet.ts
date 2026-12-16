import { type ComputedRef, computed, type Ref, readonly } from 'vue'
import { navigateTo, useRequestFetch, useRouter, useState } from '#imports'
import { LOGOUT_PATH, SESSION_PATH } from '../../server/lib/paths'
import type { SessionResponse, SessionUser } from '../../server/lib/types'
import { clientReturnTo, type LoginOptions, type LogoutOptions, loginUrl } from '../utils/url'

export type { LoginOptions, LogoutOptions, SessionResponse, SessionUser }

const STATE_KEY = 'ssojet:session'
const SIGNED_OUT: SessionResponse = { isAuthenticated: false, user: null }

/** What `useSSOJet()` returns. */
export interface SSOJetComposable {
  /** The last `/auth/session` answer, or null before the first check. */
  session: Readonly<Ref<SessionResponse | null>>
  /** The signed-in user, or null. Never contains a token. */
  user: ComputedRef<SessionUser | null>
  loggedIn: ComputedRef<boolean>
  /** The token a sign-out form must post. Null when signed out. */
  csrfToken: ComputedRef<string | null>
  /** Asks the server again who is signed in. */
  fetch: () => Promise<void>
  /** Sends the browser to `/auth/login`. */
  login: (options?: LoginOptions) => ReturnType<typeof navigateTo>
  /** Posts the sign-out form (browser only). */
  logout: (options?: LogoutOptions) => void
}

/** Session state, plus login and logout. Works during SSR and in the browser. */
export function useSSOJet(): SSOJetComposable {
  const state = useState<SessionResponse | null>(STATE_KEY, () => null)
  const requestFetch = useRequestFetch()
  const router = useRouter()

  const user = computed(() => (state.value?.isAuthenticated ? state.value.user : null))
  const loggedIn = computed(() => state.value?.isAuthenticated === true)
  const csrfToken = computed(() => (state.value?.isAuthenticated ? state.value.csrfToken : null))

  async function fetch(): Promise<void> {
    try {
      state.value = await requestFetch<SessionResponse>(SESSION_PATH, {
        headers: { accept: 'application/json' },
      })
    } catch {
      state.value = SIGNED_OUT
    }
  }

  function login(options: LoginOptions = {}) {
    return navigateTo(loginUrl(options, router.currentRoute.value.fullPath), { external: true })
  }

  function logout(options: LogoutOptions = {}): void {
    if (typeof document === 'undefined') return
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = LOGOUT_PATH
    form.style.display = 'none'
    const fields: Record<string, string> = {
      csrf_token: csrfToken.value ?? '',
      returnTo: clientReturnTo(options.returnTo),
    }
    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value
      form.appendChild(input)
    }
    document.body.appendChild(form)
    form.submit()
  }

  return { session: readonly(state), user, loggedIn, csrfToken, fetch, login, logout }
}

/** The signed-in user, or null. */
export function useUser(): ComputedRef<SessionUser | null> {
  return useSSOJet().user
}
