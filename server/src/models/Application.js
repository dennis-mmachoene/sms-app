import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Application = sequelize.define('Application', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  parentUserId: { type: DataTypes.INTEGER, allowNull: false },

  // Learner detail (denormalised at submission; copied to learners on approval)
  learnerSaId: { type: DataTypes.STRING(13), allowNull: false },
  firstName: { type: DataTypes.STRING(80), allowNull: false },
  lastName: { type: DataTypes.STRING(80), allowNull: false },
  dateOfBirth: { type: DataTypes.DATEONLY, allowNull: false },
  gender: { type: DataTypes.ENUM('Male', 'Female'), allowNull: false },
  gradeApplyingFor: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 8, max: 12 } },

  // FET (10–12) electives — JSON for flexibility
  mathsOption: { type: DataTypes.STRING(40), allowNull: true },        // 'Mathematics' | 'Mathematical Literacy'
  electives: { type: DataTypes.JSON, allowNull: true },                // [string,string,string]
  careerStream: { type: DataTypes.STRING(60), allowNull: true },

  // Previous schooling
  previousSchool: { type: DataTypes.STRING(200), allowNull: true },
  previousGrade: { type: DataTypes.STRING(20), allowNull: true },

  // Documents (relative paths under /uploads)
  birthCertificatePath: { type: DataTypes.STRING(500), allowNull: true },
  previousReportPath: { type: DataTypes.STRING(500), allowNull: true },
  proofOfResidencePath: { type: DataTypes.STRING(500), allowNull: true },

  // Status workflow
  status: {
    type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
    defaultValue: 'PENDING',
  },
  rejectionReason: { type: DataTypes.TEXT, allowNull: true },
  reviewedByUserId: { type: DataTypes.INTEGER, allowNull: true },
  reviewedAt: { type: DataTypes.DATE, allowNull: true },

  // Linked learner once approved
  resultingLearnerId: { type: DataTypes.INTEGER, allowNull: true },
}, {
  tableName: 'applications',
  indexes: [
    { fields: ['parentUserId'] },
    { fields: ['status'] },
    { fields: ['learnerSaId'] },
  ],
});
