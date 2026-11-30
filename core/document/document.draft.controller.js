const logger = require('#shared/logger/logger')
const HTTP = require('#shared/response/response.status')
const { sendSuccess, sendError } = require('#shared/response/response.sender')
const draftService = require('./document.draft.service')

const handleDraftRoute = (logTag, handler) => async (req, res) => {
  try {
    sendSuccess(res, { success: true, ...(await handler(req)) })
  } catch (error) {
    logger.error(`[document.draft.controller] ${logTag}:`, error)
    sendError(res, { status: error.status || HTTP.INTERNAL_SERVER_ERROR, message: error.message })
  }
}

const createDraftController = (sourceKey) => ({
  getMine: handleDraftRoute('getMine', async (req) => ({
    status: HTTP.OK,
    message: 'Draft retrieved',
    data: await draftService.findDraftSummary({ sourceKey, ownerUniqueCode: req.user.uniqueCode }),
  })),
  reserve: handleDraftRoute('reserve', async (req) => ({
    status: HTTP.OK,
    message: 'Draft reserved',
    data: await draftService.reserveDraft({ sourceKey, ownerUniqueCode: req.user.uniqueCode }),
  })),
  save: handleDraftRoute('save', async (req) => ({
    status: HTTP.OK,
    message: 'Draft saved',
    data: await draftService.saveDraft({
      sourceKey,
      ownerUniqueCode: req.user.uniqueCode,
      reference: req.body.reference,
      payload: req.body.payload,
    }),
  })),
  discard: handleDraftRoute('discard', async (req) => ({
    status: HTTP.OK,
    message: 'Draft discarded',
    data: await draftService.discardDraft({ sourceKey, ownerUniqueCode: req.user.uniqueCode }),
  })),
})

module.exports = { createDraftController }