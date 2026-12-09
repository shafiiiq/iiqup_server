const crypto = require('crypto')
const { TOKEN_CIPHER_ALGORITHM, TOKEN_IV_BYTES } = require('./mailbox.constant')

const resolveCipherKey = () => crypto.createHash('sha256').update(process.env.MAILBOX_TOKEN_SECRET).digest()

const encryptToken = (plainToken) => {
  const initializationVector = crypto.randomBytes(TOKEN_IV_BYTES)
  const cipher = crypto.createCipheriv(TOKEN_CIPHER_ALGORITHM, resolveCipherKey(), initializationVector)
  const encrypted = Buffer.concat([cipher.update(plainToken, 'utf8'), cipher.final()])
  return [initializationVector, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64')).join('.')
}

const decryptToken = (encryptedToken) => {
  const [initializationVector, authTag, encrypted] = encryptedToken.split('.').map((part) => Buffer.from(part, 'base64'))
  const decipher = crypto.createDecipheriv(TOKEN_CIPHER_ALGORITHM, resolveCipherKey(), initializationVector)
  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

module.exports = { encryptToken, decryptToken }