const HTTP = require('#shared/response/response.status');
const { handleNotificationRoute } = require('./notification.route.handler');
const likeDetailsService = require('./notification.like.details.service');

const getNotificationLikes = handleNotificationRoute('getNotificationLikes', async (req) => ({
  status: HTTP.OK,
  message: 'Likes retrieved',
  data: await likeDetailsService.getNotificationLikeDetails({
    notificationId: req.params.notificationId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

const getReplyLikes = handleNotificationRoute('getReplyLikes', async (req) => ({
  status: HTTP.OK,
  message: 'Likes retrieved',
  data: await likeDetailsService.getReplyLikeDetails({
    replyId: req.params.replyId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

module.exports = { getNotificationLikes, getReplyLikes };