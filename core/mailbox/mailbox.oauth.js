const { google } = require('googleapis')
const { MAILBOX_CODE_REDIRECT } = require('./mailbox.constant')

const buildOAuthClient = () =>
  new google.auth.OAuth2(
    process.env.MAILBOX_GOOGLE_CLIENT_ID,
    process.env.MAILBOX_GOOGLE_CLIENT_SECRET,
    MAILBOX_CODE_REDIRECT
  )

const exchangeAuthorizationCode = async (code) => {
  const { tokens } = await buildOAuthClient().getToken(code)
  return tokens
}

const buildAuthorizedClient = (refreshToken) => {
  const client = buildOAuthClient()
  client.setCredentials({ refresh_token: refreshToken })
  return client
}

module.exports = { exchangeAuthorizationCode, buildAuthorizedClient }