const { PRICE_COLUMN_PATTERN } = require('./email.constant')
const { richTextToPlainText, richTextToEmailHtml } = require('./email.rich.text')

const CELL_STYLE =
  'border:1px solid #000;padding:6px 10px;text-align:center;vertical-align:top;font-family:tahoma,sans-serif;font-size:13px;'
const HEADER_STYLE = `${CELL_STYLE}font-weight:bold;background:#f2f2f2;`

const isPriceColumn = (column) =>
  column.type === 'calculated' || PRICE_COLUMN_PATTERN.test(richTextToPlainText(column.label))

const buildHeaderRow = (columns) =>
  `<tr><th style="${HEADER_STYLE}">SN</th>${columns
    .map((column) => `<th style="${HEADER_STYLE}">${richTextToEmailHtml(column.label)}</th>`)
    .join('')}</tr>`

const buildItemRow = (item, columns, index) =>
  `<tr><td style="${CELL_STYLE}">${index + 1}</td>${columns
    .map((column) => `<td style="${CELL_STYLE}">${richTextToEmailHtml(item[column.id])}</td>`)
    .join('')}</tr>`

const buildItemsTableHtml = ({ columns = [], items = [] }) => {
  const visibleColumns = columns.filter((column) => !isPriceColumn(column))
  if (!visibleColumns.length || !items.length) return ''

  return `<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">${buildHeaderRow(visibleColumns)}${items
    .map((item, index) => buildItemRow(item, visibleColumns, index))
    .join('')}</table><br/>`
}

module.exports = { buildItemsTableHtml }