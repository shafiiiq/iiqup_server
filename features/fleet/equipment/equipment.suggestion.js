const equipmentModel = require('./equipment.model');

const SUGGESTION_LIMIT = 8;
const NO_OPERATOR_NAME = 'Not Assigned';

const resolveCurrentOperatorName = (certificationBody) => {
  const currentOperator = certificationBody?.[certificationBody.length - 1];
  const operatorName = currentOperator?.operatorName ?? '';
  return operatorName === NO_OPERATOR_NAME ? '' : operatorName;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchEquipmentSuggestions = async (term) => {
  const trimmedTerm = String(term || '').trim();
  if (!trimmedTerm) return [];

  const equipments = await equipmentModel
    .find({ regNo: { $regex: escapeRegex(trimmedTerm), $options: 'i' }, status: { $ne: 'sold' } })
    .select('regNo machine certificationBody')
    .sort({ regNo: 1 })
    .limit(SUGGESTION_LIMIT)
    .lean();

  return equipments.map((equipment) => {
    const operatorName = resolveCurrentOperatorName(equipment.certificationBody);
    return {
      value: equipment.regNo,
      label: `${equipment.regNo} · ${equipment.machine}`,
      fills: {
        equipment: equipment.machine,
        ...(operatorName ? { operator: operatorName } : {}),
      },
    };
  });
};

module.exports = { searchEquipmentSuggestions };