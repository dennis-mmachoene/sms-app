import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  recipientUserId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.STRING(50), allowNull: false },          // APPLICATION_APPROVED etc.
  title: { type: DataTypes.STRING(150), allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: true },
  link: { type: DataTypes.STRING(255), allowNull: true },          // path inside the SPA
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  readAt: { type: DataTypes.DATE, allowNull: true },
  meta: { type: DataTypes.JSON, allowNull: true },
}, {
  tableName: 'notifications',
  indexes: [
    { fields: ['recipientUserId'] },
    { fields: ['isRead'] },
    { fields: ['type'] },
  ],
});

export const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  actorUserId: { type: DataTypes.INTEGER, allowNull: true },
  action: { type: DataTypes.STRING(80), allowNull: false },
  entityType: { type: DataTypes.STRING(50), allowNull: true },
  entityId: { type: DataTypes.INTEGER, allowNull: true },
  meta: { type: DataTypes.JSON, allowNull: true },
  ipAddress: { type: DataTypes.STRING(64), allowNull: true },
}, {
  tableName: 'audit_logs',
  indexes: [
    { fields: ['actorUserId'] },
    { fields: ['action'] },
    { fields: ['entityType', 'entityId'] },
  ],
});
