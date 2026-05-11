import { Notification } from '../models/index.js';
import { ok, fail } from '../utils/helpers.js';

export async function listMyNotifications(req, res, next) {
  try {
    const items = await Notification.findAll({
      where: { recipientUserId: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    const unreadCount = items.filter(n => !n.isRead).length;
    return res.json(ok({ notifications: items, unreadCount }, 'Notifications'));
  } catch (err) {
    return next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const n = await Notification.findByPk(req.params.id);
    if (!n) return res.status(404).json(fail('Not found', 'NOT_FOUND'));
    if (n.recipientUserId !== req.user.id) return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    n.isRead = true;
    n.readAt = new Date();
    await n.save();
    return res.json(ok(n, 'Marked as read'));
  } catch (err) {
    return next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await Notification.update(
      { isRead: true, readAt: new Date() },
      { where: { recipientUserId: req.user.id, isRead: false } }
    );
    return res.json(ok(null, 'All marked read'));
  } catch (err) {
    return next(err);
  }
}
