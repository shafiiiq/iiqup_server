const { EMAIL_SENDER_PROFILES, DEFAULT_EMAIL_SENDER_ENV_KEY } = require('./email.sender.constant')

const resolveEmailSender = (user) => {
  const matchedProfile = EMAIL_SENDER_PROFILES.find(
    (profile) => process.env[profile.envKey] && process.env[profile.envKey] === user?.uniqueCode
  )
  return matchedProfile || EMAIL_SENDER_PROFILES.find((profile) => profile.envKey === DEFAULT_EMAIL_SENDER_ENV_KEY)
}

module.exports = { resolveEmailSender }