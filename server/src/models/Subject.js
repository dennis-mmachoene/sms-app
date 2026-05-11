import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Subject = sequelize.define('Subject', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  code: { type: DataTypes.STRING(10), allowNull: false, unique: true },
  phase: {
    type: DataTypes.ENUM('SENIOR', 'FET'),  // Senior = G8/9, FET = G10–12
    allowNull: false,
  },
  isCompulsory: { type: DataTypes.BOOLEAN, defaultValue: false },
  description: { type: DataTypes.STRING(255), allowNull: true },
}, {
  tableName: 'subjects',
});

/**
 * Which teacher teaches which subject in which classroom.
 *
 * `classroomId` is the dimension that lets two different teachers handle the
 * same subject in different classes (e.g. 10A vs 10C). It is intentionally
 * nullable — for legacy / school-wide assignments it can be left null and the
 * teacher will be considered to teach the subject across the whole grade. New
 * assignments created via the admin UI always include a classroomId.
 */
export const TeacherSubject = sequelize.define('TeacherSubject', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  teacherId: { type: DataTypes.INTEGER, allowNull: false }, // users.id
  subjectId: { type: DataTypes.INTEGER, allowNull: false },
  classroomId: { type: DataTypes.INTEGER, allowNull: true }, // classrooms.id — when null, scope = whole grade
  grade: { type: DataTypes.INTEGER, allowNull: false },
  academicYear: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'teacher_subjects',
  indexes: [
    { name: 'ts_teacherId_index', fields: ['teacherId'] },
    { name: 'ts_subjectId_grade_academicYear_index', fields: ['subjectId', 'grade', 'academicYear'] },
    { name: 'ts_classroomId_index', fields: ['classroomId'] },
    // Same teacher can teach same subject in many classrooms,
    // but should not duplicate the same (teacher, subject, classroom, year) triple.
    { unique: true, name: 'ts_unique_teacher_subject_classroom_year', fields: ['teacherId', 'subjectId', 'classroomId', 'academicYear'] },
  ],
});

/** Which subjects each learner takes (G8/9 = compulsory set, G10–12 = chosen). */
export const LearnerSubject = sequelize.define('LearnerSubject', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  learnerId: { type: DataTypes.INTEGER, allowNull: false },
  subjectId: { type: DataTypes.INTEGER, allowNull: false },
  academicYear: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'learner_subjects',
  indexes: [
    { name: 'ls_learnerId_index', fields: ['learnerId'] },
    { name: 'ls_subjectId_index', fields: ['subjectId'] },
    { unique: true, name: 'ls_unique_learner_subject_year', fields: ['learnerId', 'subjectId', 'academicYear'] },
  ],
});
