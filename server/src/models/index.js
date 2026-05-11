import { sequelize } from '../config/db.js';

import { User } from './User.js';
import { RefreshToken } from './RefreshToken.js';
import { Application } from './Application.js';
import { Learner } from './Learner.js';
import { Classroom } from './Classroom.js';
import { Subject, TeacherSubject, LearnerSubject } from './Subject.js';
import { AcademicProgress } from './AcademicProgress.js';
import { Meeting } from './Meeting.js';
import { Payment } from './Payment.js';
import { Trip, TripLearner } from './Trip.js';
import { Notification, AuditLog } from './Notification.js';

// ─────────────────────────────────────────────────────────────────
//  Associations
// ─────────────────────────────────────────────────────────────────

// User ↔ RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'userId', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

// Parent ↔ Learners (1-many)
User.hasMany(Learner, { as: 'children', foreignKey: 'parentUserId' });
Learner.belongsTo(User, { as: 'parent', foreignKey: 'parentUserId' });

// Parent ↔ Applications
User.hasMany(Application, { as: 'submittedApplications', foreignKey: 'parentUserId' });
Application.belongsTo(User, { as: 'parent', foreignKey: 'parentUserId' });
Application.belongsTo(User, { as: 'reviewer', foreignKey: 'reviewedByUserId' });
Application.belongsTo(Learner, { as: 'learner', foreignKey: 'resultingLearnerId' });
Learner.hasOne(Application, { as: 'application', foreignKey: 'resultingLearnerId' });

// Classroom ↔ Learners + class teacher
Classroom.hasMany(Learner, { foreignKey: 'classroomId', as: 'learners' });
Learner.belongsTo(Classroom, { foreignKey: 'classroomId', as: 'classroom' });
Classroom.belongsTo(User, { as: 'classTeacher', foreignKey: 'classTeacherId' });
User.hasMany(Classroom, { as: 'formClasses', foreignKey: 'classTeacherId' });

// Subjects ↔ Teachers (many-to-many through TeacherSubject, with grade+year+classroom)
User.hasMany(TeacherSubject, { foreignKey: 'teacherId', as: 'teachingAssignments' });
TeacherSubject.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });
Subject.hasMany(TeacherSubject, { foreignKey: 'subjectId' });
TeacherSubject.belongsTo(Subject, { foreignKey: 'subjectId' });

// Classroom ↔ TeacherSubject (so we can list per-classroom assignments)
Classroom.hasMany(TeacherSubject, { foreignKey: 'classroomId', as: 'teacherAssignments' });
TeacherSubject.belongsTo(Classroom, { foreignKey: 'classroomId', as: 'classroom' });

// Subjects ↔ Learners (many-to-many through LearnerSubject)
Learner.hasMany(LearnerSubject, { foreignKey: 'learnerId', as: 'subjectEnrolments' });
LearnerSubject.belongsTo(Learner, { foreignKey: 'learnerId' });
Subject.hasMany(LearnerSubject, { foreignKey: 'subjectId' });
LearnerSubject.belongsTo(Subject, { foreignKey: 'subjectId' });

// Academic progress
Learner.hasMany(AcademicProgress, { foreignKey: 'learnerId', as: 'progress' });
AcademicProgress.belongsTo(Learner, { foreignKey: 'learnerId' });
Subject.hasMany(AcademicProgress, { foreignKey: 'subjectId' });
AcademicProgress.belongsTo(Subject, { foreignKey: 'subjectId' });
User.hasMany(AcademicProgress, { foreignKey: 'recordedByUserId', as: 'marksRecorded' });
AcademicProgress.belongsTo(User, { foreignKey: 'recordedByUserId', as: 'recorder' });

// Meetings
User.hasMany(Meeting, { foreignKey: 'parentUserId', as: 'meetingsAsParent' });
User.hasMany(Meeting, { foreignKey: 'teacherUserId', as: 'meetingsAsTeacher' });
Meeting.belongsTo(User, { foreignKey: 'parentUserId', as: 'parent' });
Meeting.belongsTo(User, { foreignKey: 'teacherUserId', as: 'teacher' });
Learner.hasMany(Meeting, { foreignKey: 'learnerId' });
Meeting.belongsTo(Learner, { foreignKey: 'learnerId', as: 'learner' });

// Payments
User.hasMany(Payment, { foreignKey: 'parentUserId', as: 'payments' });
Payment.belongsTo(User, { foreignKey: 'parentUserId', as: 'parent' });
Learner.hasMany(Payment, { foreignKey: 'learnerId' });
Payment.belongsTo(Learner, { foreignKey: 'learnerId', as: 'learner' });

// Trips
User.hasMany(Trip, { foreignKey: 'coordinatorTeacherId', as: 'coordinatedTrips' });
Trip.belongsTo(User, { foreignKey: 'coordinatorTeacherId', as: 'coordinator' });
Trip.hasMany(TripLearner, { foreignKey: 'tripId', as: 'assignments' });
TripLearner.belongsTo(Trip, { foreignKey: 'tripId', as: 'trip' });
Learner.hasMany(TripLearner, { foreignKey: 'learnerId', as: 'tripAssignments' });
TripLearner.belongsTo(Learner, { foreignKey: 'learnerId', as: 'learner' });
TripLearner.belongsTo(Payment, { foreignKey: 'paymentId', as: 'payment' });
Payment.hasOne(TripLearner, { foreignKey: 'paymentId' });
Trip.belongsToMany(Learner, { through: TripLearner, foreignKey: 'tripId', otherKey: 'learnerId', as: 'learners' });
Learner.belongsToMany(Trip, { through: TripLearner, foreignKey: 'learnerId', otherKey: 'tripId', as: 'trips' });

// Notifications
User.hasMany(Notification, { foreignKey: 'recipientUserId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'recipientUserId', as: 'recipient' });

// Audit log
User.hasMany(AuditLog, { foreignKey: 'actorUserId', as: 'auditActions' });
AuditLog.belongsTo(User, { foreignKey: 'actorUserId', as: 'actor' });

export {
  sequelize,
  User,
  RefreshToken,
  Application,
  Learner,
  Classroom,
  Subject,
  TeacherSubject,
  LearnerSubject,
  AcademicProgress,
  Meeting,
  Payment,
  Trip,
  TripLearner,
  Notification,
  AuditLog,
};
