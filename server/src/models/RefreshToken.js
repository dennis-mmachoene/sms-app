import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const RefreshToken = sequelize.define('RefreshToken', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  tokenHash: { type: DataTypes.STRING(255), allowNull: false },
  userAgent: { type: DataTypes.STRING(255), allowNull: true },
  ipAddress: { type: DataTypes.STRING(64), allowNull: true },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  revokedAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'refresh_tokens',
  indexes: [
    { fields: ['userId'] },
    { fields: ['tokenHash'] },
  ],
});
