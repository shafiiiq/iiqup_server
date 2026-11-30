const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const Notification = require('./notification.model');
const { buildTabQuery } = require('./notification.query.builder');

const buildScopeQuery = async ({ uniqueCode, tab, categoryKey, personCode }) => {
  const tabQuery = await buildTabQuery({ uniqueCode, tab, categoryKey });
  if (personCode === undefined || personCode === null || personCode === '') return tabQuery;
  if (typeof personCode !== 'string') throw new AppError('personCode must be a string', HTTP.BAD_REQUEST);
  return { ...tabQuery, 'actor.uniqueCode': personCode };
};

const findScopeNotificationIds = async (scope) => Notification.distinct('_id', await buildScopeQuery(scope));

module.exports = { buildScopeQuery, findScopeNotificationIds };