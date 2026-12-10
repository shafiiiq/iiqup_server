const fs = require('fs');
const path = require('path');
const logger = require('#shared/logger/logger');

const MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.zip': 'application/zip',
};

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const loadImageAsBase64 = (filename) => {
  try {
    const imgPath = path.join(__dirname, '../../assets/images', filename);
    const buffer = fs.readFileSync(imgPath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  } catch {
    logger.warn(`[Gmail] Image not found: ${filename}`);
    return '';
  }
};

const getMimeType = (filename) =>
  MIME_TYPES[path.extname(filename).toLowerCase()] ??
  'application/octet-stream';

const formatTime = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return t;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'N/A';

const renderLocation = (location) => {
  if (Array.isArray(location)) return location.at(-1) || '';
  if (typeof location === 'string') return location;
  return '';
};

module.exports = {
  MIME_TYPES,
  MONTH_NAMES,
  loadImageAsBase64,
  getMimeType,
  formatTime,
  formatDate,
  renderLocation,
};
