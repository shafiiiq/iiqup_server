const { google } = require('googleapis')
const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')
const MailboxConnection = require('./mailbox.connection.model')
const { exchangeAuthorizationCode, buildAuthorizedClient } = require('./mailbox.oauth')
const { encryptToken, decryptToken } = require('./mailbox.token.crypto')

const findMailboxConnection = (uniqueCode) => MailboxConnection.findOne({ uniqueCode }).lean()

const connectMailbox = async ({ uniqueCode, code }) => {
  const tokens = await exchangeAuthorizationCode(code)
  if (!tokens.refresh_token) throw new AppError('Google did not return a refresh token', HTTP.BAD_REQUEST)

  const gmail = google.gmail({ version: 'v1', auth: buildAuthorizedClient(tokens.refresh_token) })
  const profile = await gmail.users.getProfile({ userId: 'me' })

  return MailboxConnection.findOneAndUpdate(
    { uniqueCode },
    {
      uniqueCode,
      gmailAddress: profile.data.emailAddress,
      encryptedRefreshToken: encryptToken(tokens.refresh_token),
    },
    { upsert: true, new: true }
  ).lean()
}

const resolveMailboxSession = async (uniqueCode) => {
  const connection = await findMailboxConnection(uniqueCode)
  if (!connection) throw new AppError('Gmail is not connected', HTTP.BAD_REQUEST)

  return {
    gmailAddress: connection.gmailAddress,
    gmail: google.gmail({
      version: 'v1',
      auth: buildAuthorizedClient(decryptToken(connection.encryptedRefreshToken)),
    }),
  }
}

module.exports = { findMailboxConnection, connectMailbox, resolveMailboxSession }