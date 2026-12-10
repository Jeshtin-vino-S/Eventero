const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { emitToUser, emitToAdmins } = require('../sockets/socketServer');

/**
 * Create a persistent Notification in MongoDB and push via Socket.IO.
 */
const notifyUser = async ({ userId, type, title, message, link = '' }) => {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
    });
    emitToUser(userId, 'notification:new', notification);
    return notification;
  } catch (error) {
    console.error('Notification error:', error.message);
  }
};

/**
 * Notify all active ADMIN users and push to role:ADMIN room.
 */
const notifyAdmins = async ({ type, title, message, link = '' }) => {
  try {
    const admins = await User.find({ role: 'ADMIN', isActive: true }).select('_id');
    if (admins.length === 0) return;

    const docs = await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        type,
        title,
        message,
        link,
      }))
    );

    emitToAdmins('notification:new', docs[0]);
  } catch (error) {
    console.error('Admin notification error:', error.message);
  }
};

/**
 * Record a platform ActivityLog entry.
 */
const logActivity = async ({ actorId = null, action, targetType = '', targetId = null, details = '' }) => {
  try {
    await ActivityLog.create({
      actor: actorId,
      action,
      targetType,
      targetId,
      details,
    });
  } catch (error) {
    console.error('ActivityLog error:', error.message);
  }
};

module.exports = { notifyUser, notifyAdmins, logActivity };
