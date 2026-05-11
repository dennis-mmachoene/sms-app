import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  email: {
    type: DataTypes.STRING(190),
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  role: {
    type: DataTypes.ENUM('parent', 'teacher', 'admin'),
    allowNull: false,
  },
  firstName: { type: DataTypes.STRING(80), allowNull: false },
  lastName: { type: DataTypes.STRING(80), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: true },
  saIdNumber: { type: DataTypes.STRING(13), allowNull: true, unique: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  isEmailVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  emailVerificationToken: { type: DataTypes.STRING(64), allowNull: true },
  // teacher-only:
  staffNumber: { type: DataTypes.STRING(20), allowNull: true, unique: true },
  qualifications: { type: DataTypes.STRING(255), allowNull: true },
  // admin-only flag — only the principal can authorise overflow classrooms
  isPrincipal: { type: DataTypes.BOOLEAN, defaultValue: false },
  lastLoginAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'users',
  indexes: [
    { fields: ['role'] },
    { fields: ['isActive'] },
    { fields: ['isPrincipal'] },
  ],
});
