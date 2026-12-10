const EMAIL_SENDER_PROFILES = [
  { envKey: 'PREPARED_BY_SHAHEEN', name: 'SHAHEEN', title: 'Admin Assistant' },
  { envKey: 'PREPARED_BY_SANA', name: 'SANA SALIM', title: 'HR & Admin Assistant' },
  { envKey: 'PREPARED_BY_NAJIYA', name: 'NAJIYA', title: 'Admin / Document Controller' },
  { envKey: 'PREPARED_BY_SHYMA', name: 'SHYMA AMEENA', title: 'Admin Manager' },
]

const DEFAULT_EMAIL_SENDER_ENV_KEY = 'PREPARED_BY_SHYMA'

module.exports = { EMAIL_SENDER_PROFILES, DEFAULT_EMAIL_SENDER_ENV_KEY }