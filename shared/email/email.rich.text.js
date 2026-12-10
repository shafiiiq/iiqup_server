const BLOCK_BREAK_PATTERN = /<\s*br\s*\/?>|<\/(p|div|li|h[1-6])>/gi
const TAG_PATTERN = /<[^>]*>/g

const ENTITY_REPLACEMENTS = [
  [/&nbsp;/g, ' '],
  [/&lt;/g, '<'],
  [/&gt;/g, '>'],
  [/&quot;/g, '"'],
  [/&#39;/g, "'"],
  [/&amp;/g, '&'],
]

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const richTextToPlainText = (value) => {
  const withoutTags = String(value ?? '').replace(BLOCK_BREAK_PATTERN, '\n').replace(TAG_PATTERN, '')
  return ENTITY_REPLACEMENTS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), withoutTags).trim()
}

const richTextToEmailHtml = (value) => escapeHtml(richTextToPlainText(value)).replace(/\n/g, '<br/>')

module.exports = { escapeHtml, richTextToPlainText, richTextToEmailHtml }