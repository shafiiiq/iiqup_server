const HTTP = require('#shared/response/response.status');
const UploadSession = require('#core/upload/upload.model');
const documentModel = require('./document.model');
const documentService = require('./document.service');
const { DOCUMENT_UPLOAD_FEATURE } = require('./document.helper');

const buildFileMatchKey = (fileName, fileSize) => `${fileSize}:${fileName}`;

const findUnregisteredSessions = async ({ sourceType, sourceId, uploadedBy, files }) => {
  if (files.length === 0) return [];
  const uniqueFileFilters = [
    ...new Map(
      files.map((file) => [buildFileMatchKey(file.name, file.size), { originalName: file.name, fileSize: file.size }])
    ).values(),
  ];
  const sessions = await UploadSession.find({
    feature: DOCUMENT_UPLOAD_FEATURE,
    context: sourceType,
    entityId: sourceId,
    uploadedBy,
    status: 'completed',
    $or: uniqueFileFilters,
  })
    .sort({ createdAt: 1 })
    .select('_id originalName fileSize')
    .lean();

  const registeredSessionIds = new Set(
    await documentModel.distinct('uploadSessionId', {
      uploadSessionId: { $in: sessions.map((session) => session._id.toString()) },
    })
  );
  return sessions.filter((session) => !registeredSessionIds.has(session._id.toString()));
};

const groupSessionsByFileMatchKey = (sessions) => {
  const sessionsByFileMatchKey = new Map();
  sessions.forEach((session) => {
    const matchKey = buildFileMatchKey(session.originalName, session.fileSize);
    sessionsByFileMatchKey.set(matchKey, [...(sessionsByFileMatchKey.get(matchKey) || []), session]);
  });
  return sessionsByFileMatchKey;
};

const recoverDocuments = async ({ sourceType, sourceId, area, files, emptyDirectories, uploadedBy }) => {
  const sessions = await findUnregisteredSessions({ sourceType, sourceId, uploadedBy, files });
  const sessionsByFileMatchKey = groupSessionsByFileMatchKey(sessions);

  const matchedSessionIds = [];
  const directoryBySessionId = {};
  const unmatchedFileNames = [];

  files.forEach((file) => {
    const matchingSessions = sessionsByFileMatchKey.get(buildFileMatchKey(file.name, file.size));
    const matchedSession = matchingSessions ? matchingSessions.shift() : null;
    if (!matchedSession) {
      unmatchedFileNames.push(file.directory ? `${file.directory}/${file.name}` : file.name);
      return;
    }
    const sessionId = matchedSession._id.toString();
    matchedSessionIds.push(sessionId);
    if (file.directory) directoryBySessionId[sessionId] = file.directory;
  });

  const registrationResult = await documentService.registerUploadedDocuments({
    sourceType,
    sourceId,
    sessionIds: matchedSessionIds,
    uploadedBy,
    folderId: null,
    area,
    directoryBySessionId,
    emptyDirectories,
  });

  return {
    status: HTTP.OK,
    message: 'Recovery batch finished',
    data: { recoveredCount: registrationResult.data.length, unmatchedFileNames },
  };
};

module.exports = { recoverDocuments };