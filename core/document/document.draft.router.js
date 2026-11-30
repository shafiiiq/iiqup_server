const express = require('express')
const { createDraftController } = require('./document.draft.controller')

const createDocumentDraftRouter = (sourceKey) => {
  const router = express.Router()
  const controller = createDraftController(sourceKey)

  router.get('/', controller.getMine)
  router.post('/reserve', controller.reserve)
  router.put('/', controller.save)
  router.delete('/', controller.discard)

  return router
}

module.exports = { createDocumentDraftRouter }