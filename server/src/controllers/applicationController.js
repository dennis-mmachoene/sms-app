import { Op, fn, col } from 'sequelize';
import {
  Application,
  Learner,
  User,
  Subject,
  LearnerSubject,
  Classroom,
  AuditLog,
  Notification,
  sequelize,
} from '../models/index.js';
import { validateSAID } from '../utils/saIdValidator.js';
import {
  isValidFETCombination,
  SUBJECTS_GRADE_8_9,
  COMPULSORY_FET,
  streamSignature,
  findStreamBySignature,
} from '../config/curriculum.js';
import { generateLearnerCode, ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';
import { emailService } from '../services/emailService.js';

export async function submitApplication(req, res, next) {
  try {
    const {
      learnerSaId, firstName, lastName, gradeApplyingFor,
      mathsOption, electives, careerStream,
      previousSchool, previousGrade,
    } = req.body;

    // SA ID validation
    const saValidation = validateSAID(learnerSaId);
    if (!saValidation.valid) {
      return res.status(400).json(fail(`Invalid SA ID: ${saValidation.reason}`, 'INVALID_SA_ID'));
    }

    // Uniqueness checks
    const existingLearner = await Learner.findOne({ where: { saIdNumber: learnerSaId } });
    if (existingLearner) {
      return res.status(409).json(fail('A learner with this SA ID is already enrolled', 'SA_ID_EXISTS'));
    }
    const existingPending = await Application.findOne({
      where: { learnerSaId, status: { [Op.in]: ['PENDING', 'APPROVED'] } },
    });
    if (existingPending) {
      return res.status(409).json(fail('An application for this SA ID is already in progress', 'APPLICATION_EXISTS'));
    }

    const grade = parseInt(gradeApplyingFor, 10);

    // FET subject validation
    let parsedElectives = null;
    if (grade >= 10) {
      let electivesArr = electives;
      if (typeof electivesArr === 'string') {
        try { electivesArr = JSON.parse(electivesArr); } catch { electivesArr = electivesArr.split(',').map(s => s.trim()); }
      }
      const fetCheck = isValidFETCombination(mathsOption, electivesArr || []);
      if (!fetCheck.valid) {
        return res.status(400).json(fail(`Invalid FET subject combination: ${fetCheck.reason}`, 'INVALID_SUBJECTS'));
      }
      parsedElectives = electivesArr;
    }

    // Multer attached files
    const files = req.files || {};
    const birthCertificate = files.birthCertificate?.[0]?.filename || null;
    const previousReport = files.previousReport?.[0]?.filename || null;
    const proofOfResidence = files.proofOfResidence?.[0]?.filename || null;

    const application = await Application.create({
      parentUserId: req.user.id,
      learnerSaId,
      firstName,
      lastName,
      dateOfBirth: saValidation.dob,
      gender: saValidation.gender,
      gradeApplyingFor: grade,
      mathsOption: grade >= 10 ? mathsOption : null,
      electives: parsedElectives,
      careerStream: careerStream || null,
      previousSchool: previousSchool || null,
      previousGrade: previousGrade || null,
      birthCertificatePath: birthCertificate,
      previousReportPath: previousReport,
      proofOfResidencePath: proofOfResidence,
      status: 'PENDING',
    });

    await AuditLog.create({
      actorUserId: req.user.id,
      action: 'APPLICATION_SUBMITTED',
      entityType: 'application',
      entityId: application.id,
      ipAddress: req.ip,
    });

    emailService.applicationReceived(req.user.email, req.user.firstName, `${firstName} ${lastName}`, application.id).catch(() => {});

    // Notify all admins
    const admins = await User.findAll({ where: { role: 'admin', isActive: true } });
    await Promise.all(admins.map(a => Notification.create({
      recipientUserId: a.id,
      type: 'APPLICATION_SUBMITTED',
      title: 'New application received',
      body: `${req.user.firstName} ${req.user.lastName} submitted an application for ${firstName} ${lastName} (Grade ${grade}).`,
      link: `/admin/applications/${application.id}`,
      meta: { applicationId: application.id },
    })));

    return res.status(201).json(ok(application, 'Application submitted'));
  } catch (err) {
    return next(err);
  }
}

export async function listApplications(req, res, next) {
  try {
    const { status, search, grade } = req.query;
    const { page, limit, offset } = paginate(req.query);

    const where = {};
    if (status) where.status = status;
    if (grade) where.gradeApplyingFor = grade;

    // Parents: only their own
    if (req.user.role === 'parent') where.parentUserId = req.user.id;

    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { learnerSaId: { [Op.like]: `%${search}%` } },
      ];
    }

    const { rows, count } = await Application.findAndCountAll({
      where,
      include: [
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: User, as: 'reviewer', attributes: ['id', 'firstName', 'lastName'] },
      ],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
    });

    return res.json(ok({ applications: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Applications fetched'));
  } catch (err) {
    return next(err);
  }
}

export async function getApplication(req, res, next) {
  try {
    const application = await Application.findByPk(req.params.id, {
      include: [
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: User, as: 'reviewer', attributes: ['id', 'firstName', 'lastName'] },
        { model: Learner, as: 'learner' },
      ],
    });
    if (!application) return res.status(404).json(fail('Application not found', 'NOT_FOUND'));

    // Parents can only see their own
    if (req.user.role === 'parent' && application.parentUserId !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }
    return res.json(ok(application, 'Application detail'));
  } catch (err) {
    return next(err);
  }
}

/**
 * Approve an application.
 *
 *  • Senior phase (G8/G9): place into any classroom for that grade with capacity.
 *  • FET phase (G10–G12): place into a classroom whose `streamSignature`
 *    matches the applicant's (mathsOption + electives). Different streams
 *    NEVER share a classroom.
 *
 * If no suitable classroom has capacity the request fails with `NO_CAPACITY`
 * and surfaces enough detail for the admin UI to invite the principal to add
 * an overflow classroom.
 */
export async function approveApplication(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const application = await Application.findByPk(req.params.id, { transaction: t });
    if (!application) {
      await t.rollback();
      return res.status(404).json(fail('Application not found', 'NOT_FOUND'));
    }
    if (application.status !== 'PENDING') {
      await t.rollback();
      return res.status(400).json(fail(`Application is already ${application.status}`, 'INVALID_STATE'));
    }

    const academicYear = new Date().getFullYear();
    const isFET = application.gradeApplyingFor >= 10;
    const sig = isFET ? streamSignature(application.mathsOption, application.electives) : null;

    // Candidate classrooms — same grade + year, and matching stream (or null for senior)
    const candidates = await Classroom.findAll({
      where: {
        grade: application.gradeApplyingFor,
        academicYear,
        ...(isFET ? { streamSignature: sig } : { streamSignature: null }),
      },
      transaction: t,
    });

    if (candidates.length === 0) {
      await t.rollback();
      const stream = findStreamBySignature(sig);
      const reason = isFET
        ? `No classroom exists for Grade ${application.gradeApplyingFor} ${stream?.label || 'this stream'}. The principal must add a classroom for this stream before this application can be approved.`
        : `No classroom exists for Grade ${application.gradeApplyingFor}. Add a classroom and try again.`;
      return res.status(409).json(fail(reason, 'NO_CAPACITY', {
        grade: application.gradeApplyingFor,
        streamSignature: sig,
        stream,
        existingClasses: [],
      }));
    }

    // Count current enrolment per candidate
    const counts = await Learner.findAll({
      where: {
        classroomId: { [Op.in]: candidates.map(c => c.id) },
        status: 'ACTIVE',
      },
      attributes: ['classroomId', [fn('COUNT', col('id')), 'enrolled']],
      group: ['classroomId'],
      raw: true,
      transaction: t,
    });
    const enrolledMap = new Map(counts.map(c => [c.classroomId, parseInt(c.enrolled, 10)]));

    // Pick the first classroom (alphabetical) that still has capacity
    candidates.sort((a, b) => a.name.localeCompare(b.name));
    const classroom = candidates.find(c => (enrolledMap.get(c.id) || 0) < c.capacity);

    if (!classroom) {
      await t.rollback();
      const stream = findStreamBySignature(sig);
      const detail = candidates.map(c => ({
        id: c.id,
        name: c.name,
        capacity: c.capacity,
        enrolled: enrolledMap.get(c.id) || 0,
      }));
      const reason = isFET
        ? `Every Grade ${application.gradeApplyingFor} ${stream?.label || 'stream'} class is at capacity. The principal must authorise an overflow classroom before this application can be approved.`
        : `Every Grade ${application.gradeApplyingFor} class is at capacity. Add a new classroom and try again.`;
      return res.status(409).json(fail(reason, 'NO_CAPACITY', {
        grade: application.gradeApplyingFor,
        streamSignature: sig,
        stream,
        existingClasses: detail,
      }));
    }

    // Generate learner code — find the highest sequence for this year
    const prefix = `MHS-${academicYear}-`;
    const lastLearner = await Learner.findOne({
      where: {
        learnerCode: { [Op.like]: `${prefix}%` },
      },
      order: [['learnerCode', 'DESC']],
      lock: t.LOCK.UPDATE, // prevent race conditions under concurrent approvals
      transaction: t,
    });

    const nextSeq = lastLearner
      ? parseInt(lastLearner.learnerCode.replace(prefix, ''), 10) + 1
      : 1;

    const learnerCode = generateLearnerCode(academicYear, nextSeq);

    const learner = await Learner.create({
      learnerCode,
      saIdNumber: application.learnerSaId,
      firstName: application.firstName,
      lastName: application.lastName,
      dateOfBirth: application.dateOfBirth,
      gender: application.gender,
      grade: application.gradeApplyingFor,
      classroomId: classroom.id,
      parentUserId: application.parentUserId,
      applicationId: application.id,
      mathsOption: application.mathsOption,
      electives: application.electives,
      careerStream: application.careerStream,
      enrolledAt: new Date(),
      status: 'ACTIVE',
    }, { transaction: t });

    // Enroll learner in subjects
    let subjectNames = [];
    if (application.gradeApplyingFor <= 9) {
      subjectNames = SUBJECTS_GRADE_8_9;
    } else {
      subjectNames = [...COMPULSORY_FET, application.mathsOption, ...(application.electives || [])];
    }
    const subjects = await Subject.findAll({ where: { name: subjectNames }, transaction: t });
    await Promise.all(subjects.map(s => LearnerSubject.create({
      learnerId: learner.id,
      subjectId: s.id,
      academicYear,
    }, { transaction: t })));

    // Update application
    application.status = 'APPROVED';
    application.reviewedByUserId = req.user.id;
    application.reviewedAt = new Date();
    application.resultingLearnerId = learner.id;
    await application.save({ transaction: t });

    await AuditLog.create({
      actorUserId: req.user.id,
      action: 'APPLICATION_APPROVED',
      entityType: 'application',
      entityId: application.id,
      meta: { learnerCode, learnerId: learner.id, classroomId: classroom.id, classroomName: classroom.name },
      ipAddress: req.ip,
    }, { transaction: t });

    await t.commit();

    // Notify parent
    const parent = await User.findByPk(application.parentUserId);
    emailService.applicationApproved(parent.email, parent.firstName, `${learner.firstName} ${learner.lastName}`, learnerCode).catch(() => {});
    await Notification.create({
      recipientUserId: parent.id,
      type: 'APPLICATION_APPROVED',
      title: 'Application approved',
      body: `${learner.firstName} has been enrolled in ${classroom.name}. Learner code: ${learnerCode}`,
      link: `/parent/applications/${application.id}`,
      meta: { learnerCode, classroomName: classroom.name },
    });

    return res.json(ok({ application, learner, learnerCode, classroom: { id: classroom.id, name: classroom.name } }, 'Application approved'));
  } catch (err) {
    await t.rollback();
    return next(err);
  }
}

/**
 * Reject an application. Accepts the rejection text under `reason`,
 * `rejectionReason`, or `note` for backward compatibility with older clients.
 */
export async function rejectApplication(req, res, next) {
  try {
    const reasonText = req.body?.reason || req.body?.rejectionReason || req.body?.note || '';
    if (!reasonText || reasonText.trim().length < 5) {
      return res.status(400).json(fail('A rejection reason of at least 5 characters is required', 'REASON_REQUIRED'));
    }

    const application = await Application.findByPk(req.params.id);
    if (!application) return res.status(404).json(fail('Application not found', 'NOT_FOUND'));
    if (application.status !== 'PENDING') {
      return res.status(400).json(fail(`Application is already ${application.status}`, 'INVALID_STATE'));
    }

    application.status = 'REJECTED';
    application.rejectionReason = reasonText.trim();
    application.reviewedByUserId = req.user.id;
    application.reviewedAt = new Date();
    await application.save();

    await AuditLog.create({
      actorUserId: req.user.id,
      action: 'APPLICATION_REJECTED',
      entityType: 'application',
      entityId: application.id,
      meta: { reason: reasonText.trim() },
      ipAddress: req.ip,
    });

    const parent = await User.findByPk(application.parentUserId);
    emailService.applicationRejected(parent.email, parent.firstName, `${application.firstName} ${application.lastName}`, reasonText.trim()).catch(() => {});
    await Notification.create({
      recipientUserId: parent.id,
      type: 'APPLICATION_REJECTED',
      title: 'Application rejected',
      body: reasonText.trim(),
      link: `/parent/applications/${application.id}`,
    });

    return res.json(ok(application, 'Application rejected'));
  } catch (err) {
    return next(err);
  }
}
