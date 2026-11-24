const { DOCUMENT_ACTIVITY_TYPE } = require('#core/document/document.activity.constant')

const AMENDMENT_TITLE_SUFFIX = ' (Amendment)'
const AMENDMENT_BODY_LINE = 'Amendment\n'
const EDITED_TITLE_PREFIX = 'Edited '
const EDITED_BODY_LINE = 'Edited\n'

const buildDocumentTitle = ({ featureLink, partyName, isAmendment, isEdited = false }) =>
  `${isEdited ? EDITED_TITLE_PREFIX : ''}${featureLink.label} ${featureLink.reference} for ${partyName}${isAmendment ? AMENDMENT_TITLE_SUFFIX : ''}`

const buildCreatedMessage = ({ featureLink, partyName }) => {
  const title = buildDocumentTitle({ featureLink, partyName, isAmendment: false })
  return { title, body: `${title}\nDraft created. Wait until it is sent for approval.` }
}

const buildSubmittedBody = ({ actorName, isAmendment, isEdited }) => {
  if (isAmendment) return `${actorName} sent the amendment for approval.`
  if (isEdited) return `${actorName} sent the edited document for approval.`
  return `${actorName} sent it for approval.`
}

const buildSignedBody = ({ actorName, signing, isAmendment, isEdited, nextSignerName }) => {
  const signedTarget = isAmendment ? 'the amendment ' : isEdited ? 'the edited document ' : ''
  const signedPart = `${actorName} signed ${signedTarget}as ${signing.slotLabel}.`
  return `${signedPart} Next to sign: ${signing.pendingSlots[0].label} (${nextSignerName}).`
}

const buildApprovedBody = ({ actorName, featureLink, partyName, isAmendment, isEdited }) =>
  `${actorName} approved ${featureLink.label.toLowerCase()}${isAmendment ? ' amendment' : isEdited ? ' (edited)' : ''} ${featureLink.reference}, for ${partyName}`

const buildActivityBody = ({ activityType, actorName, signing, isAmendment, isEdited, nextSignerName }) => {
  switch (activityType) {
    case DOCUMENT_ACTIVITY_TYPE.SUBMITTED:
      return buildSubmittedBody({ actorName, isAmendment, isEdited })
    case DOCUMENT_ACTIVITY_TYPE.SIGNED:
      return buildSignedBody({ actorName, signing, isAmendment, isEdited, nextSignerName })
    case DOCUMENT_ACTIVITY_TYPE.AMENDED:
      return `${actorName} amended it.`
    case DOCUMENT_ACTIVITY_TYPE.EDITED:
      return `${actorName} edited it.`
    default:
      return `${actorName} updated it.`
  }
}

const buildActivityMessage = ({
  activityType,
  actorName,
  featureLink,
  partyName,
  signing,
  isAmendment,
  isEdited = false,
  nextSignerName,
}) => {
  const amendmentLine = isAmendment ? AMENDMENT_BODY_LINE : isEdited ? EDITED_BODY_LINE : ''
  const isApproval = activityType === DOCUMENT_ACTIVITY_TYPE.SIGNED && signing.pendingSlots.length === 0

  if (isApproval) {
    const approvedBody = buildApprovedBody({ actorName, featureLink, partyName, isAmendment, isEdited })
    return { title: approvedBody, activityBody: `${amendmentLine}${approvedBody}`, body: `${amendmentLine}${approvedBody}` }
  }

  const title = buildDocumentTitle({ featureLink, partyName, isAmendment, isEdited })
  const bodyTitle = buildDocumentTitle({ featureLink, partyName, isAmendment: false })
  const baseBody = buildActivityBody({ activityType, actorName, signing, isAmendment, isEdited, nextSignerName })
  return {
    title,
    activityBody: `${amendmentLine}${baseBody}`,
    body: `${amendmentLine}${bodyTitle}\n${baseBody}`,
  }
}

module.exports = { buildCreatedMessage, buildActivityMessage }