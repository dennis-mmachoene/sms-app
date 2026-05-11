import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

/**
 * A classroom is the smallest unit of class allocation.
 *
 *  - For Senior phase (G8/G9) every classroom carries the same compulsory
 *    subjects, so `streamSignature` is null.
 *  - For FET (G10–G12) classrooms are stream-pure: every learner in the
 *    classroom takes exactly the same maths option AND the same three
 *    electives.  We capture that as the `streamSignature` string —
 *    canonical form `"<maths>|<sortedElectives,comma-separated>"`.
 *    Compare with `streamSignature(maths, electives)` from
 *    `config/curriculum.js`.
 *
 *  `isOverflow` is set when the principal (only) authorised an extra
 *  classroom because an existing one was full.  This is informational —
 *  it does not change behaviour, but admin reports surface it.
 */
export const Classroom = sequelize.define('Classroom', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(40), allowNull: false }, // '8A', '10C', etc.
  grade: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 8, max: 12 } },
  academicYear: { type: DataTypes.INTEGER, allowNull: false },
  classTeacherId: { type: DataTypes.INTEGER, allowNull: true }, // FK users (role=teacher)
  capacity: { type: DataTypes.INTEGER, defaultValue: 40 },
  streamSignature: { type: DataTypes.STRING(255), allowNull: true },
  isOverflow: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
  tableName: 'classrooms',
  indexes: [
    { fields: ['grade'] },
    { fields: ['academicYear'] },
    { fields: ['classTeacherId'] },
    { fields: ['streamSignature'] },
    { unique: true, fields: ['name', 'academicYear'] },
  ],
});
