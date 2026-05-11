import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  reference: { type: DataTypes.STRING(40), allowNull: false, unique: true }, // PAY-YYYY-XXXXXXXX
  parentUserId: { type: DataTypes.INTEGER, allowNull: false },
  learnerId: { type: DataTypes.INTEGER, allowNull: true },     // null if generic fee
  tripId: { type: DataTypes.INTEGER, allowNull: true },        // populated if trip payment

  type: {
    type: DataTypes.ENUM('SCHOOL_FEES', 'TRIP', 'UNIFORM', 'BOOKS', 'OTHER'),
    allowNull: false,
  },
  description: { type: DataTypes.STRING(255), allowNull: true },
  amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), defaultValue: 'ZAR' },

  status: {
    type: DataTypes.ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED'),
    defaultValue: 'PENDING',
  },
  gatewayRef: { type: DataTypes.STRING(100), allowNull: true },
  gatewayName: { type: DataTypes.STRING(40), defaultValue: 'MOCK_GATEWAY' },
  paidAt: { type: DataTypes.DATE, allowNull: true },
  failureReason: { type: DataTypes.STRING(255), allowNull: true },
  receiptPath: { type: DataTypes.STRING(500), allowNull: true },
}, {
  tableName: 'payments',
  indexes: [
    { fields: ['parentUserId'] },
    { fields: ['learnerId'] },
    { fields: ['tripId'] },
    { fields: ['status'] },
    { fields: ['type'] },
  ],
});
