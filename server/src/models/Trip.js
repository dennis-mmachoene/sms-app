import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Trip = sequelize.define('Trip', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  venue: { type: DataTypes.STRING(200), allowNull: false },
  tripDate: { type: DataTypes.DATEONLY, allowNull: false },
  departureTime: { type: DataTypes.STRING(10), allowNull: true },   // HH:MM
  returnTime: { type: DataTypes.STRING(10), allowNull: true },
  cost: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  capacity: { type: DataTypes.INTEGER, allowNull: true },
  coordinatorTeacherId: { type: DataTypes.INTEGER, allowNull: false },
  targetGrades: { type: DataTypes.JSON, allowNull: true },         // [8,9] etc
  status: {
    type: DataTypes.ENUM('OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED'),
    defaultValue: 'OPEN',
  },
}, {
  tableName: 'trips',
  indexes: [
    { fields: ['status'] },
    { fields: ['coordinatorTeacherId'] },
    { fields: ['tripDate'] },
  ],
});

export const TripLearner = sequelize.define('TripLearner', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  tripId: { type: DataTypes.INTEGER, allowNull: false },
  learnerId: { type: DataTypes.INTEGER, allowNull: false },
  consentSubmitted: { type: DataTypes.BOOLEAN, defaultValue: false },
  consentSubmittedAt: { type: DataTypes.DATE, allowNull: true },
  consentFormPath: { type: DataTypes.STRING(500), allowNull: true },
  paymentId: { type: DataTypes.INTEGER, allowNull: true },
  specialNeeds: { type: DataTypes.TEXT, allowNull: true },
  attended: {
    type: DataTypes.ENUM('PENDING', 'PRESENT', 'ABSENT'),
    defaultValue: 'PENDING',
  },
  attendanceMarkedByUserId: { type: DataTypes.INTEGER, allowNull: true },
  attendanceMarkedAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'trip_learners',
  indexes: [
    { fields: ['tripId'] },
    { fields: ['learnerId'] },
    { unique: true, fields: ['tripId', 'learnerId'] },
  ],
});
