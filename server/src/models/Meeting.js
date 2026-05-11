import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Meeting = sequelize.define('Meeting', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  parentUserId: { type: DataTypes.INTEGER, allowNull: false },
  teacherUserId: { type: DataTypes.INTEGER, allowNull: false },
  learnerId: { type: DataTypes.INTEGER, allowNull: false },
  proposedDate: { type: DataTypes.DATE, allowNull: false },
  confirmedDate: { type: DataTypes.DATE, allowNull: true },
  topic: { type: DataTypes.STRING(255), allowNull: false },
  parentNote: { type: DataTypes.TEXT, allowNull: true },
  teacherNote: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'),
    defaultValue: 'PENDING',
  },
  meetingType: {
    type: DataTypes.ENUM('IN_PERSON', 'VIRTUAL', 'PHONE'),
    defaultValue: 'IN_PERSON',
  },
  location: { type: DataTypes.STRING(200), allowNull: true },
}, {
  tableName: 'meetings',
  indexes: [
    { fields: ['parentUserId'] },
    { fields: ['teacherUserId'] },
    { fields: ['learnerId'] },
    { fields: ['status'] },
    { fields: ['proposedDate'] },
  ],
});
