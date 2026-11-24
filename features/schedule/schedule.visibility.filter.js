const buildVisibleScheduleFilter = (uniqueCode) => ({
  $or: [{ createdByCode: uniqueCode }, { participantCodes: uniqueCode }, { assigneeCode: uniqueCode }],
});

module.exports = { buildVisibleScheduleFilter };