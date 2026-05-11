import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const AcademicProgress = sequelize.define('AcademicProgress', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  learnerId: { type: DataTypes.INTEGER, allowNull: false },
  subjectId: { type: DataTypes.INTEGER, allowNull: false },
  term: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 4 },
  },
  academicYear: { type: DataTypes.INTEGER, allowNull: false },
  mark: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: { min: 0, max: 100 },
  },
  comment: { type: DataTypes.TEXT, allowNull: true },
  recordedByUserId: { type: DataTypes.INTEGER, allowNull: false }, // teacher user
}, {
  tableName: 'academic_progress',
  indexes: [
    { fields: ['learnerId'] },
    { fields: ['subjectId'] },
    { fields: ['academicYear', 'term'] },
    { unique: true, fields: ['learnerId', 'subjectId', 'term', 'academicYear'] },
  ],
});
