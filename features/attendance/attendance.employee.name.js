const Mechanic = require('#features/user/mechanic/mechanic.model');

const SUPER_ADMIN_PIN = 1;
const WORKSHOP_MANAGER_PIN = 15;

const resolveEmployeeName = async (pin) => {
  if (pin === SUPER_ADMIN_PIN) return process.env.SUPER_ADMIN_NAME;
  if (pin === WORKSHOP_MANAGER_PIN) return process.env.WORKSHOP_MANAGER_EMP_NAME;

  const mechanic = await Mechanic.findOne({ zktecoPin: pin });
  return mechanic?.name || null;
};

module.exports = { resolveEmployeeName };