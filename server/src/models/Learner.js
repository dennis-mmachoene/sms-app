import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Learner = sequelize.define('Learner', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  learnerCode: { type: DataTypes.STRING(20), allowNull: false, unique: true }, // MHS-2026-0001
  saIdNumber: { type: DataTypes.STRING(13), allowNull: false, unique: true },

  firstName: { type: DataTypes.STRING(80), allowNull: false },
  lastName: { type: DataTypes.STRING(80), allowNull: false },
  dateOfBirth: { type: DataTypes.DATEONLY, allowNull: false },
  gender: { type: DataTypes.ENUM('Male', 'Female'), allowNull: false },

  grade: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 8, max: 12 } },
  classroomId: { type: DataTypes.INTEGER, allowNull: true },         // FK to classrooms
  parentUserId: { type: DataTypes.INTEGER, allowNull: false },        // FK to users
  applicationId: { type: DataTypes.INTEGER, allowNull: true },        // FK to applications

  // FET subject choices
  mathsOption: { type: DataTypes.STRING(40), allowNull: true },
  electives: { type: DataTypes.JSON, allowNull: true },
  careerStream: { type: DataTypes.STRING(60), allowNull: true },

  enrolledAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'INACTIVE', 'GRADUATED', 'TRANSFERRED'),
    defaultValue: 'ACTIVE',
  },
  notes: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'learners',
  indexes: [
    { fields: ['parentUserId'] },
    { fields: ['classroomId'] },
    { fields: ['grade'] },
    { fields: ['status'] },
  ],
});
