const listInvolvedCodes = (schedule) => [
  ...new Set([schedule.createdByCode, ...(schedule.participantCodes || []), schedule.assigneeCode].filter(Boolean)),
];

module.exports = { listInvolvedCodes };