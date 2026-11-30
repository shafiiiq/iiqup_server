const { PREPARED_BY_OPTIONS } = require('#features/commercials/hire/hire.constant');

const resolveReminderTargetCodes = () => {
  const codes = [
    process.env.OPERATIONS_SUPERVISOR,
    ...PREPARED_BY_OPTIONS.map((option) => process.env[option.envKey]),
    process.env.MANAGER,
    process.env.PURCHASE_MANAGER,
    process.env.WORKSHOP_MANAGER,
    process.env.ACCOUNTS,
    process.env.CEO,
    process.env.MD,
  ];
  return [...new Set(codes.filter(Boolean))];
};

module.exports = { resolveReminderTargetCodes };