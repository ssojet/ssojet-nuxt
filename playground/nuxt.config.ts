export default defineNuxtConfig({
  modules: ['../src/module'],
  ssojet: {
    forwardLoginParams: ['connection_id', 'login_hint'],
  },
  devtools: { enabled: false },
  compatibilityDate: '2025-07-15',
})
