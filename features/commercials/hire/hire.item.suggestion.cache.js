const HireOrder = require('./hire.model')
const {
  HIRE_ITEM_SUGGESTION_COLUMNS,
  HIRE_ITEM_SUGGESTION_PAGE_SIZE,
  HIRE_ITEM_SUGGESTION_MAX_PAGE_SIZE,
} = require('./hire.constant')

const cachedEntriesByColumn = new Map()

const stripMarkup = (value) => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()

const loadSuggestionEntries = async (column) => {
  const itemField = `$items.${column}`
  const rows = await HireOrder.aggregate([
    { $sort: { createdAt: -1 } },
    { $project: { items: 1 } },
    { $unwind: '$items' },
    { $match: { [`items.${column}`]: { $type: 'string', $ne: '' } } },
    { $group: { _id: { $toLower: { $trim: { input: itemField } } }, value: { $first: itemField } } },
    { $project: { _id: 0, value: 1 } },
  ])

  return rows.map((row) => ({ value: row.value, searchKey: stripMarkup(row.value) }))
}

const getSuggestionEntries = (column) => {
  if (!cachedEntriesByColumn.has(column)) {
    const entriesPromise = loadSuggestionEntries(column).catch((error) => {
      cachedEntriesByColumn.delete(column)
      throw error
    })
    cachedEntriesByColumn.set(column, entriesPromise)
  }
  return cachedEntriesByColumn.get(column)
}

const invalidateItemSuggestionCache = () => {
  cachedEntriesByColumn.clear()
  warmItemSuggestionCache().catch(() => undefined)
}

const warmItemSuggestionCache = () => Promise.all(HIRE_ITEM_SUGGESTION_COLUMNS.map(getSuggestionEntries))

const searchItemSuggestions = async (column, term, offset, limit) => {
  const entries = await getSuggestionEntries(column)
  const searchKey = stripMarkup(term)
  if (!searchKey) return { items: [], hasMore: false }

  const safeOffset = Math.max(0, Number(offset) || 0)
  const safeLimit = Math.min(HIRE_ITEM_SUGGESTION_MAX_PAGE_SIZE, Math.max(1, Number(limit) || HIRE_ITEM_SUGGESTION_PAGE_SIZE))
  const matches = entries.filter((entry) => entry.searchKey.includes(searchKey))

  return {
    items: matches.slice(safeOffset, safeOffset + safeLimit).map(({ value }) => ({ value })),
    hasMore: matches.length > safeOffset + safeLimit,
  }
}

module.exports = { searchItemSuggestions, invalidateItemSuggestionCache, warmItemSuggestionCache }