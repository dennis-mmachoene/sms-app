-- ════════════════════════════════════════════════════════════════════
--  Lesedi SMS — Mahlasedi Senior Secondary School
--  Database: MySQL 8.0+ schema
-- ════════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS lesedi_sms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lesedi_sms;

SET FOREIGN_KEY_CHECKS = 0;

-- Drop in dependency-safe order
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS trip_learners;
DROP TABLE IF EXISTS trips;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS meetings;
DROP TABLE IF EXISTS academic_progress;
DROP TABLE IF EXISTS learner_subjects;
DROP TABLE IF EXISTS teacher_subjects;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS learners;
DROP TABLE IF EXISTS classrooms;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ────────────────────────────────────────────────────────────────────
--  USERS — parents, teachers, admins
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id                       INT AUTO_INCREMENT PRIMARY KEY,
  email                    VARCHAR(190) NOT NULL UNIQUE,
  passwordHash             VARCHAR(255) NOT NULL,
  role                     ENUM('parent','teacher','admin') NOT NULL,
  firstName                VARCHAR(80) NOT NULL,
  lastName                 VARCHAR(80) NOT NULL,
  phone                    VARCHAR(20) NULL,
  saIdNumber               VARCHAR(13) NULL UNIQUE,
  isActive                 BOOLEAN NOT NULL DEFAULT TRUE,
  isEmailVerified          BOOLEAN NOT NULL DEFAULT FALSE,
  emailVerificationToken   VARCHAR(64) NULL,
  staffNumber              VARCHAR(20) NULL UNIQUE,
  qualifications           VARCHAR(255) NULL,
  lastLoginAt              DATETIME NULL,
  createdAt                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role     (role),
  INDEX idx_users_active   (isActive)
);

-- ────────────────────────────────────────────────────────────────────
--  REFRESH TOKENS — server-side token tracking, supports revocation
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE refresh_tokens (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  userId       INT NOT NULL,
  tokenHash    VARCHAR(255) NOT NULL,
  userAgent    VARCHAR(255) NULL,
  ipAddress    VARCHAR(64) NULL,
  expiresAt    DATETIME NOT NULL,
  revokedAt    DATETIME NULL,
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rt_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_rt_user (userId),
  INDEX idx_rt_hash (tokenHash)
);

-- ────────────────────────────────────────────────────────────────────
--  CLASSROOMS — physical classes, with class teacher
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE classrooms (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(40) NOT NULL,
  grade           INT NOT NULL,
  academicYear    INT NOT NULL,
  classTeacherId  INT NULL,
  capacity        INT NOT NULL DEFAULT 40,
  createdAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cls_teacher FOREIGN KEY (classTeacherId) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_cls_grade  CHECK (grade BETWEEN 8 AND 12),
  UNIQUE KEY uq_cls_name_year (name, academicYear),
  INDEX idx_cls_grade   (grade),
  INDEX idx_cls_year    (academicYear),
  INDEX idx_cls_teacher (classTeacherId)
);

-- ────────────────────────────────────────────────────────────────────
--  APPLICATIONS — parent enrolment requests
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE applications (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  parentUserId         INT NOT NULL,
  learnerSaId          VARCHAR(13) NOT NULL,
  firstName            VARCHAR(80) NOT NULL,
  lastName             VARCHAR(80) NOT NULL,
  dateOfBirth          DATE NOT NULL,
  gender               ENUM('Male','Female') NOT NULL,
  gradeApplyingFor     INT NOT NULL,
  mathsOption          VARCHAR(40) NULL,
  electives            JSON NULL,
  careerStream         VARCHAR(60) NULL,
  previousSchool       VARCHAR(200) NULL,
  previousGrade        VARCHAR(20) NULL,
  birthCertificatePath VARCHAR(500) NULL,
  previousReportPath   VARCHAR(500) NULL,
  proofOfResidencePath VARCHAR(500) NULL,
  status               ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  rejectionReason      TEXT NULL,
  reviewedByUserId     INT NULL,
  reviewedAt           DATETIME NULL,
  resultingLearnerId   INT NULL,
  createdAt            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_app_parent   FOREIGN KEY (parentUserId)     REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_reviewer FOREIGN KEY (reviewedByUserId) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_app_grade   CHECK (gradeApplyingFor BETWEEN 8 AND 12),
  INDEX idx_app_parent (parentUserId),
  INDEX idx_app_status (status),
  INDEX idx_app_sa     (learnerSaId)
);

-- ────────────────────────────────────────────────────────────────────
--  LEARNERS — enrolled learners
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE learners (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  learnerCode     VARCHAR(20) NOT NULL UNIQUE,
  saIdNumber      VARCHAR(13) NOT NULL UNIQUE,
  firstName       VARCHAR(80) NOT NULL,
  lastName        VARCHAR(80) NOT NULL,
  dateOfBirth     DATE NOT NULL,
  gender          ENUM('Male','Female') NOT NULL,
  grade           INT NOT NULL,
  classroomId     INT NULL,
  parentUserId    INT NOT NULL,
  applicationId   INT NULL,
  mathsOption     VARCHAR(40) NULL,
  electives       JSON NULL,
  careerStream    VARCHAR(60) NULL,
  enrolledAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status          ENUM('ACTIVE','INACTIVE','GRADUATED','TRANSFERRED') NOT NULL DEFAULT 'ACTIVE',
  notes           TEXT NULL,
  createdAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lrn_class  FOREIGN KEY (classroomId)   REFERENCES classrooms(id)  ON DELETE SET NULL,
  CONSTRAINT fk_lrn_parent FOREIGN KEY (parentUserId)  REFERENCES users(id)       ON DELETE RESTRICT,
  CONSTRAINT fk_lrn_app    FOREIGN KEY (applicationId) REFERENCES applications(id) ON DELETE SET NULL,
  CONSTRAINT chk_lrn_grade CHECK (grade BETWEEN 8 AND 12),
  INDEX idx_lrn_parent (parentUserId),
  INDEX idx_lrn_class  (classroomId),
  INDEX idx_lrn_grade  (grade),
  INDEX idx_lrn_status (status)
);

ALTER TABLE applications
  ADD CONSTRAINT fk_app_resulting_lrn
  FOREIGN KEY (resultingLearnerId) REFERENCES learners(id) ON DELETE SET NULL;

-- ────────────────────────────────────────────────────────────────────
--  SUBJECTS + JOIN TABLES
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE subjects (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(80) NOT NULL UNIQUE,
  code         VARCHAR(10) NOT NULL UNIQUE,
  phase        ENUM('SENIOR','FET') NOT NULL,
  isCompulsory BOOLEAN NOT NULL DEFAULT FALSE,
  description  VARCHAR(255) NULL,
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE teacher_subjects (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  teacherId    INT NOT NULL,
  subjectId    INT NOT NULL,
  grade        INT NOT NULL,
  academicYear INT NOT NULL,
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ts_teacher FOREIGN KEY (teacherId) REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_ts_subject FOREIGN KEY (subjectId) REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE KEY uq_ts (teacherId, subjectId, grade, academicYear),
  INDEX idx_ts_teacher (teacherId),
  INDEX idx_ts_combo   (subjectId, grade, academicYear)
);

CREATE TABLE learner_subjects (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  learnerId    INT NOT NULL,
  subjectId    INT NOT NULL,
  academicYear INT NOT NULL,
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ls_learner FOREIGN KEY (learnerId) REFERENCES learners(id) ON DELETE CASCADE,
  CONSTRAINT fk_ls_subject FOREIGN KEY (subjectId) REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE KEY uq_ls (learnerId, subjectId, academicYear),
  INDEX idx_ls_learner (learnerId),
  INDEX idx_ls_subject (subjectId)
);

-- ────────────────────────────────────────────────────────────────────
--  ACADEMIC PROGRESS — marks
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE academic_progress (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  learnerId         INT NOT NULL,
  subjectId         INT NOT NULL,
  term              INT NOT NULL,
  academicYear      INT NOT NULL,
  mark              DECIMAL(5,2) NOT NULL,
  comment           TEXT NULL,
  recordedByUserId  INT NOT NULL,
  createdAt         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ap_learner   FOREIGN KEY (learnerId)        REFERENCES learners(id)  ON DELETE CASCADE,
  CONSTRAINT fk_ap_subject   FOREIGN KEY (subjectId)        REFERENCES subjects(id)  ON DELETE CASCADE,
  CONSTRAINT fk_ap_recorder  FOREIGN KEY (recordedByUserId) REFERENCES users(id)     ON DELETE RESTRICT,
  CONSTRAINT chk_ap_term     CHECK (term BETWEEN 1 AND 4),
  CONSTRAINT chk_ap_mark     CHECK (mark BETWEEN 0 AND 100),
  UNIQUE KEY uq_ap (learnerId, subjectId, term, academicYear),
  INDEX idx_ap_learner (learnerId),
  INDEX idx_ap_subject (subjectId),
  INDEX idx_ap_period  (academicYear, term)
);

-- ────────────────────────────────────────────────────────────────────
--  MEETINGS — parent ↔ teacher
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE meetings (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  parentUserId   INT NOT NULL,
  teacherUserId  INT NOT NULL,
  learnerId      INT NOT NULL,
  proposedDate   DATETIME NOT NULL,
  confirmedDate  DATETIME NULL,
  topic          VARCHAR(255) NOT NULL,
  parentNote     TEXT NULL,
  teacherNote    TEXT NULL,
  status         ENUM('PENDING','APPROVED','REJECTED','CANCELLED','COMPLETED') NOT NULL DEFAULT 'PENDING',
  meetingType    ENUM('IN_PERSON','VIRTUAL','PHONE') NOT NULL DEFAULT 'IN_PERSON',
  location       VARCHAR(200) NULL,
  createdAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mt_parent  FOREIGN KEY (parentUserId)  REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_mt_teacher FOREIGN KEY (teacherUserId) REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_mt_learner FOREIGN KEY (learnerId)     REFERENCES learners(id) ON DELETE CASCADE,
  INDEX idx_mt_parent  (parentUserId),
  INDEX idx_mt_teacher (teacherUserId),
  INDEX idx_mt_status  (status),
  INDEX idx_mt_date    (proposedDate)
);

-- ────────────────────────────────────────────────────────────────────
--  PAYMENTS
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  reference      VARCHAR(40) NOT NULL UNIQUE,
  parentUserId   INT NOT NULL,
  learnerId      INT NULL,
  tripId         INT NULL,
  type           ENUM('SCHOOL_FEES','TRIP','UNIFORM','BOOKS','OTHER') NOT NULL,
  description    VARCHAR(255) NULL,
  amount         DECIMAL(10,2) NOT NULL,
  currency       VARCHAR(3) NOT NULL DEFAULT 'ZAR',
  status         ENUM('PENDING','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  gatewayRef     VARCHAR(100) NULL,
  gatewayName    VARCHAR(40) NOT NULL DEFAULT 'MOCK_GATEWAY',
  paidAt         DATETIME NULL,
  failureReason  VARCHAR(255) NULL,
  receiptPath    VARCHAR(500) NULL,
  createdAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pay_parent  FOREIGN KEY (parentUserId) REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_pay_learner FOREIGN KEY (learnerId)    REFERENCES learners(id) ON DELETE SET NULL,
  INDEX idx_pay_parent  (parentUserId),
  INDEX idx_pay_learner (learnerId),
  INDEX idx_pay_trip    (tripId),
  INDEX idx_pay_status  (status),
  INDEX idx_pay_type    (type)
);

-- ────────────────────────────────────────────────────────────────────
--  TRIPS + TRIP-LEARNER ASSIGNMENTS
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE trips (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  name                  VARCHAR(150) NOT NULL,
  description           TEXT NULL,
  venue                 VARCHAR(200) NOT NULL,
  tripDate              DATE NOT NULL,
  departureTime         VARCHAR(10) NULL,
  returnTime            VARCHAR(10) NULL,
  cost                  DECIMAL(10,2) NOT NULL DEFAULT 0,
  capacity              INT NULL,
  coordinatorTeacherId  INT NOT NULL,
  targetGrades          JSON NULL,
  status                ENUM('OPEN','CLOSED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'OPEN',
  createdAt             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_trip_coord FOREIGN KEY (coordinatorTeacherId) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_trip_status (status),
  INDEX idx_trip_coord  (coordinatorTeacherId),
  INDEX idx_trip_date   (tripDate)
);

CREATE TABLE trip_learners (
  id                          INT AUTO_INCREMENT PRIMARY KEY,
  tripId                      INT NOT NULL,
  learnerId                   INT NOT NULL,
  consentSubmitted            BOOLEAN NOT NULL DEFAULT FALSE,
  consentSubmittedAt          DATETIME NULL,
  consentFormPath             VARCHAR(500) NULL,
  paymentId                   INT NULL,
  specialNeeds                TEXT NULL,
  attended                    ENUM('PENDING','PRESENT','ABSENT') NOT NULL DEFAULT 'PENDING',
  attendanceMarkedByUserId    INT NULL,
  attendanceMarkedAt          DATETIME NULL,
  createdAt                   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt                   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tl_trip    FOREIGN KEY (tripId)                   REFERENCES trips(id)    ON DELETE CASCADE,
  CONSTRAINT fk_tl_learner FOREIGN KEY (learnerId)                REFERENCES learners(id) ON DELETE CASCADE,
  CONSTRAINT fk_tl_payment FOREIGN KEY (paymentId)                REFERENCES payments(id) ON DELETE SET NULL,
  CONSTRAINT fk_tl_marker  FOREIGN KEY (attendanceMarkedByUserId) REFERENCES users(id)    ON DELETE SET NULL,
  UNIQUE KEY uq_tl (tripId, learnerId),
  INDEX idx_tl_trip    (tripId),
  INDEX idx_tl_learner (learnerId)
);

-- ────────────────────────────────────────────────────────────────────
--  NOTIFICATIONS + AUDIT LOG
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  recipientUserId INT NOT NULL,
  type            VARCHAR(50) NOT NULL,
  title           VARCHAR(150) NOT NULL,
  body            TEXT NULL,
  link            VARCHAR(255) NULL,
  isRead          BOOLEAN NOT NULL DEFAULT FALSE,
  readAt          DATETIME NULL,
  meta            JSON NULL,
  createdAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (recipientUserId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user (recipientUserId),
  INDEX idx_notif_read (isRead),
  INDEX idx_notif_type (type)
);

CREATE TABLE audit_logs (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  actorUserId    INT NULL,
  action         VARCHAR(80) NOT NULL,
  entityType     VARCHAR(50) NULL,
  entityId       INT NULL,
  meta           JSON NULL,
  ipAddress      VARCHAR(64) NULL,
  createdAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actorUserId) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_actor  (actorUserId),
  INDEX idx_audit_action (action),
  INDEX idx_audit_entity (entityType, entityId)
);
