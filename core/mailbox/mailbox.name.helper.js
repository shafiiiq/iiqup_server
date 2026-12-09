const extractFirstName = (value) => (value ? value.split('-')[0].trim() : '')

module.exports = { extractFirstName }