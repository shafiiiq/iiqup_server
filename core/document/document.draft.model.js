const mongoose = require('mongoose')

const documentDraftSchema = new mongoose.Schema(
  {
    sourceKey: { type: String, required: true },
    ownerUniqueCode: { type: String, required: true },
    reference: { type: String, required: true },
    counter: { type: Number, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true, minimize: false }
)

documentDraftSchema.index({ sourceKey: 1, ownerUniqueCode: 1 }, { unique: true })
documentDraftSchema.index({ sourceKey: 1, reference: 1 }, { unique: true })
documentDraftSchema.index({ sourceKey: 1, counter: 1 }, { unique: true })

module.exports = mongoose.model('DocumentDraft', documentDraftSchema)