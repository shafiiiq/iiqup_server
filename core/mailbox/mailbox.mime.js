const { randomUUID } = require('crypto')

const LINE_BREAK = '\r\n'
const BASE64_LINE_LENGTH = 76

const wrapBase64 = (buffer) =>
  buffer.toString('base64').replace(new RegExp(`(.{${BASE64_LINE_LENGTH}})`, 'g'), `$1${LINE_BREAK}`)

const encodeHeaderText = (value) => `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`

const buildTextPart = (contentType, content, boundary) => [
  `--${boundary}`,
  `Content-Type: ${contentType}; charset=utf-8`,
  'Content-Transfer-Encoding: base64',
  '',
  wrapBase64(Buffer.from(content, 'utf8')),
]

const buildAttachmentPart = (attachment, boundary) => [
  `--${boundary}`,
  `Content-Type: ${attachment.mimeType}; name="${attachment.filename}"`,
  'Content-Transfer-Encoding: base64',
  `Content-Disposition: attachment; filename="${attachment.filename}"`,
  '',
  wrapBase64(Buffer.from(attachment.content)),
]

const buildMimeMessage = ({ from, to, subject, html, text, attachments = [], inReplyTo, references }) => {
  const mixedBoundary = `mixed_${randomUUID()}`
  const alternativeBoundary = `alternative_${randomUUID()}`

  const lines = [
    `From: ${from}`,
    ...(to ? [`To: ${to}`] : []),
    `Subject: ${encodeHeaderText(subject)}`,
    'MIME-Version: 1.0',
    ...(inReplyTo ? [`In-Reply-To: ${inReplyTo}`] : []),
    ...(references ? [`References: ${references}`] : []),
    `Content-Type: multipart/mixed; boundary="${mixedBoundary}"`,
    '',
    `--${mixedBoundary}`,
    `Content-Type: multipart/alternative; boundary="${alternativeBoundary}"`,
    '',
    ...buildTextPart('text/plain', text, alternativeBoundary),
    ...buildTextPart('text/html', html, alternativeBoundary),
    `--${alternativeBoundary}--`,
    ...attachments.flatMap((attachment) => buildAttachmentPart(attachment, mixedBoundary)),
    `--${mixedBoundary}--`,
  ]

  return lines.join(LINE_BREAK)
}

const encodeRawMessage = (mimeMessage) => Buffer.from(mimeMessage, 'utf8').toString('base64url')

module.exports = { buildMimeMessage, encodeRawMessage }