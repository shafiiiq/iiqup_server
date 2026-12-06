const mongoose = require('mongoose');
const { ACTIVITY_SOURCES } = require('./activity.constant');

const MAX_UNSEEN_REFERENCES_PER_SOURCE = 2000;

const readUnseenReferencesBySource = (requestBody) => {
  const unseenReferencesBySource = requestBody?.unseenReferencesBySource || {};

  return Object.fromEntries(
    Object.values(ACTIVITY_SOURCES).map((source) => {
      const references = Array.isArray(unseenReferencesBySource[source]) ? unseenReferencesBySource[source] : [];
      const validReferences = references
        .filter((reference) => mongoose.Types.ObjectId.isValid(reference))
        .slice(0, MAX_UNSEEN_REFERENCES_PER_SOURCE);
      return [source, validReferences];
    })
  );
};

module.exports = { readUnseenReferencesBySource };