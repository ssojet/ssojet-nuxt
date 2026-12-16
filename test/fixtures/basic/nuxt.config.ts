// A real Nuxt app for the flow tests. Configuration comes from the environment
// the test passes to the server process, exactly as in production.
export default defineNuxtConfig({
  modules: ['../../../src/module'],
  ssojet: {
    forwardLoginParams: ['login_hint'],
  },
  devtools: { enabled: false },
  telemetry: false,
  compatibilityDate: '2025-07-15',
})
