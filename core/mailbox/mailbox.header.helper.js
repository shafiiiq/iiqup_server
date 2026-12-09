const readHeader = (headers, headerName) =>
  headers.find((header) => header.name.toLowerCase() === headerName.toLowerCase())?.value || ''

module.exports = { readHeader }