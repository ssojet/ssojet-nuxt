import { installFetchRewrite } from '../../../../support/fetch-rewrite'

// Test only: route the fake SSOJet tenant to the local mock OIDC provider.
export default defineNitroPlugin(() => {
  const target = process.env.SSOJET_TEST_IDP_URL
  if (target) installFetchRewrite(target, () => true)
})
