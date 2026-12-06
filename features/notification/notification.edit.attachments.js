const removeAttachmentsByPath = (attachments, removedAttachmentPaths) => {
  const removedPaths = new Set(
    Array.isArray(removedAttachmentPaths)
      ? removedAttachmentPaths.filter((filePath) => typeof filePath === 'string')
      : []
  );
  return (attachments || []).filter((attachment) => !removedPaths.has(attachment.filePath));
};

module.exports = { removeAttachmentsByPath };