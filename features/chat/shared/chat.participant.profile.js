const Staff = require('../../user/staff/staff.model');
const Mechanic = require('../../user/mechanic/mechanic.model');
const Operator = require('../../user/operator/operator.model');

const MODEL_BY_USER_TYPE = { staff: Staff, mechanic: Mechanic, operator: Operator };

const attachProfilePics = async (participants) => {
  const userIdsByType = {};
  participants.forEach((participant) => {
    userIdsByType[participant.userType] = [...(userIdsByType[participant.userType] || []), participant.userId];
  });

  const pathGroups = await Promise.all(
    Object.entries(userIdsByType).map(async ([userType, userIds]) => {
      const Model = MODEL_BY_USER_TYPE[userType];
      if (!Model) return [];
      const users = await Model.find({ _id: { $in: userIds } })
        .select('profilePic.filePath')
        .lean();
      return users.map((user) => [String(user._id), user.profilePic?.filePath || '']);
    })
  );

  const pathByUserId = new Map(pathGroups.flat());
  return participants.map((participant) => ({
    ...participant,
    profilePic: { filePath: pathByUserId.get(String(participant.userId)) || '' },
  }));
};

module.exports = { attachProfilePics };