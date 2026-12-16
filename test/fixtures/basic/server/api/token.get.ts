export default defineEventHandler(async (event) => {
  return { accessToken: await getSSOJetAccessToken(event) }
})
