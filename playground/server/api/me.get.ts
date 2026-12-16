export default defineEventHandler(async (event) => {
  const user = await requireSSOJetUser(event)
  return { sub: user.sub, email: user.email ?? null }
})
