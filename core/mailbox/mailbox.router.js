const express = require('express')
const controller = require('./mailbox.controller')

const router = express.Router()

router.get('/connection', controller.getMailboxConnection)
router.post('/connection/authorize', controller.authorizeMailbox)
router.get('/documents/:sourceKey/replies', controller.getReplyCandidates)
router.post('/documents/:sourceKey/draft', controller.createDraft)

module.exports = router