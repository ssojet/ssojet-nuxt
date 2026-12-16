import { defineComponent, h, type PropType } from 'vue'
import { useRoute } from '#imports'
import { LOGOUT_PATH } from '../../server/lib/paths'
import { useSSOJet } from '../composables/ssojet'
import { clientReturnTo, loginUrl } from '../utils/url'

/**
 * A link to `/auth/login`. A plain `<a>`: it works before hydration and
 * without JavaScript. Attributes (class, style...) go on the link.
 */
export const SignInButton = defineComponent({
  name: 'SignInButton',
  props: {
    /** Path to return to after login. Default: the current page. */
    returnTo: { type: String, default: undefined },
    connectionId: { type: String, default: undefined },
    loginHint: { type: String, default: undefined },
    params: { type: Object as PropType<Record<string, string>>, default: undefined },
  },
  setup(props, { slots }) {
    const route = useRoute()
    return () =>
      h(
        'a',
        {
          href: loginUrl(
            {
              ...(props.returnTo === undefined ? {} : { returnTo: props.returnTo }),
              ...(props.connectionId === undefined ? {} : { connectionId: props.connectionId }),
              ...(props.loginHint === undefined ? {} : { loginHint: props.loginHint }),
              ...(props.params === undefined ? {} : { params: props.params }),
            },
            route.fullPath,
          ),
          'data-ssojet': 'sign-in',
        },
        slots.default?.() ?? 'Sign in',
      )
  },
})

/**
 * A form that posts to `/auth/logout` with the CSRF token. A real form: it
 * works before hydration and without JavaScript. Attributes go on the button.
 */
export const SignOutButton = defineComponent({
  name: 'SignOutButton',
  inheritAttrs: false,
  props: {
    /** Path to land on after logout. Default `/`. */
    returnTo: { type: String, default: '/' },
  },
  setup(props, { slots, attrs }) {
    const { csrfToken } = useSSOJet()
    return () =>
      h('form', { method: 'post', action: LOGOUT_PATH, 'data-ssojet': 'sign-out' }, [
        h('input', { type: 'hidden', name: 'csrf_token', value: csrfToken.value ?? '' }),
        h('input', { type: 'hidden', name: 'returnTo', value: clientReturnTo(props.returnTo) }),
        h('button', { type: 'submit', ...attrs }, slots.default?.() ?? 'Sign out'),
      ])
  },
})
