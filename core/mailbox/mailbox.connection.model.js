const mongoose = require('mongoose')

const mailboxConnectionSchema = new mongoose.Schema(
  {
    uniqueCode: { type: String, required: true, unique: true },
    gmailAddress: { type: String, required: true },
    encryptedRefreshToken: { type: String, required: true },
  },
  { timestamps: true }
)

module.exports = mongoose.model('mailboxconnections', mailboxConnectionSchema)