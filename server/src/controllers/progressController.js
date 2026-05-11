import { Op } from 'sequelize';
import {
  AcademicProgress,
  Learner,
  Subject,
  TeacherSubject,
  Classroom,
  LearnerSubject,
  User,
  Notification,
} from '../models/index.js';
import { ok, fail } from '../utils/helpers.js';
import { emailService } from '../services/emailService.js';
import { generateReportCardPdf } from '../services/reportCardService.js';

export async function getLearnerProgress(req, res, next) {
  try {
    const { learnerId } = req.params;
    const { academicYear } = req.query;
    const learner = await Learner.findByPk(learnerId);
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));

    if (req.user.role === 'parent' && learner.parentUserId !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }

    const where = { learnerId };
    if (academicYear) where.academicYear = academicYear;

    const progress = await AcademicProgress.findAll({
      where,
      include: [
        { model: Subject, attributes: ['id', 'name', 'code', 'phase'] },
        { model: User, as: 'recorder', attributes: ['id', 'firstName', 'lastName'] },
      ],
      order: [['academicYear', 'DESC'], ['term', 'ASC'], ['subjectId', 'ASC']],
    });

    return res.json(ok({ learner, progress }, 'Progress fetched'));
  } catch (err) {
    return next(err);
  }
}

export async function recordMark(req, res, next) {
  try {
    const { learnerId, subjectId, term, academicYear, mark, comment } = req.body;
    const learner = await Learner.findByPk(learnerId);
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));

    // Teacher must teach this subject for this learner's grade and year — and,
    // if the assignment is classroom-scoped, for this learner's classroom.
    if (req.user.role !== 'admin') {
      const assignments = await TeacherSubject.findAll({
        where: {
          teacherId: req.user.id,
          subjectId,
          grade: learner.grade,
          academicYear,
        },
      });
      if (assignments.length === 0) {
        return res.status(403).json(fail('You are not assigned to teach this subject for this grade', 'NOT_ASSIGNED'));
      }
      // If at least one of the assignments has a classroomId, enforce match.
      const scoped = assignments.filter(a => a.classroomId != null);
      if (scoped.length > 0 && !scoped.some(a => a.classroomId === learner.classroomId)) {
        return res.status(403).json(fail('You are not assigned to this learner\'s class for this subject', 'NOT_ASSIGNED'));
      }
    }

    const numMark = parseFloat(mark);
    if (Number.isNaN(numMark) || numMark < 0 || numMark > 100) {
      return res.status(400).json(fail('Mark must be a number between 0 and 100', 'INVALID_MARK'));
    }

    const [record, created] = await AcademicProgress.findOrCreate({
      where: { learnerId, subjectId, term, academicYear },
      defaults: {
        learnerId, subjectId, term, academicYear,
        mark: numMark, comment: comment || null,
        recordedByUserId: req.user.id,
      },
    });

    if (!created) {
      record.mark = numMark;
      record.comment = comment || record.comment;
      record.recordedByUserId = req.user.id;
      await record.save();
      // No notification on update — parent was already notified when the mark was first recorded
    } else {
      // Only notify parent when a mark is recorded for the first time
      const subject = await Subject.findByPk(subjectId);
      const parent = await User.findByPk(learner.parentUserId);
      if (parent) {
        emailService.marksUpdated(
          parent.email, parent.firstName,
          `${learner.firstName} ${learner.lastName}`,
          subject?.name || 'Subject', term, numMark
        ).catch(() => { });
        await Notification.create({
          recipientUserId: parent.id,
          type: 'MARK_UPDATED',
          title: `${subject?.name} mark recorded — ${learner.firstName}`,
          body: `Term ${term}: ${numMark}%`,
          link: `/parent/progress?learner=${learner.id}`,
        });
      }
    }

    return res.json(ok(record, created ? 'Mark recorded' : 'Mark updated'));
  } catch (err) {
    return next(err);
  }
}

export async function updateMark(req, res, next) {
  try {
    const { mark, comment } = req.body;
    const record = await AcademicProgress.findByPk(req.params.id);
    if (!record) return res.status(404).json(fail('Progress record not found', 'NOT_FOUND'));

    const learner = await Learner.findByPk(record.learnerId);
    if (req.user.role !== 'admin') {
      const assignments = await TeacherSubject.findAll({
        where: {
          teacherId: req.user.id,
          subjectId: record.subjectId,
          grade: learner.grade,
          academicYear: record.academicYear,
        },
      });
      if (assignments.length === 0) {
        return res.status(403).json(fail('Not assigned to this subject', 'NOT_ASSIGNED'));
      }
      const scoped = assignments.filter(a => a.classroomId != null);
      if (scoped.length > 0 && !scoped.some(a => a.classroomId === learner.classroomId)) {
        return res.status(403).json(fail('Not assigned to this learner\'s class', 'NOT_ASSIGNED'));
      }
    }

    if (mark !== undefined) {
      const numMark = parseFloat(mark);
      if (Number.isNaN(numMark) || numMark < 0 || numMark > 100) {
        return res.status(400).json(fail('Mark must be 0–100', 'INVALID_MARK'));
      }
      record.mark = numMark;
    }
    if (comment !== undefined) record.comment = comment;
    record.recordedByUserId = req.user.id;
    await record.save();
    return res.json(ok(record, 'Mark updated'));
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/progress/markable?subjectId=&grade=&term=&academicYear=
 *
 * Returns the learners a teacher can mark for a given subject + grade + term.
 * Output is a flat list of `{ id, firstName, lastName, learnerCode, classroomId, classroomName, existingMark }`
 * which is what the TeacherMarks page expects.
 *
 * Scoping rules:
 *  • Admins see all learners in the grade.
 *  • Teachers see only learners in classrooms they're assigned to teach this
 *    subject in (via TeacherSubject.classroomId).  If the teacher has at
 *    least one classroom-less assignment for this subject+grade, all learners
 *    in the grade are visible (legacy behaviour for school-wide assignments).
 */
export async function getMarkableLearners(req, res, next) {
  try {
    const subjectId = parseInt(req.query.subjectId, 10);
    const grade = parseInt(req.query.grade, 10);
    const term = parseInt(req.query.term, 10) || 1;
    const academicYear = parseInt(req.query.academicYear, 10) || new Date().getFullYear();

    if (!subjectId || !grade) {
      return res.status(400).json(fail('subjectId and grade are required', 'MISSING_PARAMS'));
    }

    const where = { grade, status: 'ACTIVE' };

    if (req.user.role !== 'admin') {
      const assignments = await TeacherSubject.findAll({
        where: { teacherId: req.user.id, subjectId, grade, academicYear },
      });
      if (assignments.length === 0) {
        return res.status(403).json(fail('Not assigned to this subject for this grade', 'NOT_ASSIGNED'));
      }
      const classroomIds = assignments.map(a => a.classroomId).filter(Boolean);
      const hasUnscoped = assignments.some(a => a.classroomId == null);
      // If every assignment is classroom-scoped, restrict to those classrooms.
      if (!hasUnscoped && classroomIds.length > 0) {
        where.classroomId = { [Op.in]: classroomIds };
      }
    }

    const learners = await Learner.findAll({
      where,
      include: [
        { model: Classroom, as: 'classroom', attributes: ['id', 'name'] },
        {
          model: AcademicProgress, as: 'progress',
          where: { subjectId, term, academicYear },
          required: false,
          attributes: ['id', 'mark', 'term', 'academicYear', 'comment'],
        },
        {
          // Make sure the learner is actually enrolled in this subject.
          model: LearnerSubject, as: 'subjectEnrolments',
          where: { subjectId, academicYear },
          required: true,
          attributes: ['id'],
        },
      ],
      order: [['lastName', 'ASC'], ['firstName', 'ASC']],
    });

    const flat = learners.map(l => {
      const json = l.toJSON();
      const existing = (json.progress || []).find(p => p.term === term && p.academicYear === academicYear);
      return {
        id: json.id,
        firstName: json.firstName,
        lastName: json.lastName,
        learnerCode: json.learnerCode,
        classroomId: json.classroomId,
        classroomName: json.classroom?.name || null,
        existingMark: existing ? Number(existing.mark) : null,
        existingMarkId: existing?.id || null,
        existingComment: existing?.comment || null,
      };
    });

    return res.json(ok(flat, 'Markable learners'));
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/progress/:learnerId/report-card?term=&academicYear=
 *
 * Generates a PDF report card for a single learner — but only if EVERY learner
 * in that learner's classroom has marks recorded for EVERY subject they're
 * enrolled in for the requested term + year.  This is the "term lock" rule:
 * report cards become available to parents only once the admin / class teacher
 * has finalised marks for the whole class.
 *
 * If the term is not yet finalised the response is 409 with code
 * `MARKS_NOT_FINALIZED` and a count of outstanding marks so admin/teachers
 * can chase them down.
 */
export async function downloadReportCard(req, res, next) {
  try {
    const learnerId = parseInt(req.params.learnerId, 10);
    const term = parseInt(req.query.term, 10);
    const academicYear = parseInt(req.query.academicYear, 10) || new Date().getFullYear();

    if (!term || term < 1 || term > 4) {
      return res.status(400).json(fail('term (1–4) is required', 'MISSING_PARAMS'));
    }

    const learner = await Learner.findByPk(learnerId, {
      include: [
        {
          model: Classroom, as: 'classroom',
          include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName'] }],
        },
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email'] },
        {
          model: LearnerSubject, as: 'subjectEnrolments',
          where: { academicYear },
          required: false,
          include: [{ model: Subject }],
        },
      ],
    });
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));

    if (req.user.role === 'parent' && learner.parentUserId !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }
    if (!learner.classroomId) {
      return res.status(400).json(fail('Learner is not assigned to a classroom', 'NO_CLASSROOM'));
    }

    // Term lock — every classmate × every enrolled subject must have a mark.
    const classmates = await Learner.findAll({
      where: { classroomId: learner.classroomId, status: 'ACTIVE' },
      include: [{
        model: LearnerSubject, as: 'subjectEnrolments',
        where: { academicYear }, required: false,
        attributes: ['subjectId'],
      }],
    });

    const expectedPairs = [];
    for (const cm of classmates) {
      for (const e of cm.subjectEnrolments || []) {
        expectedPairs.push(`${cm.id}-${e.subjectId}`);
      }
    }

    const recorded = await AcademicProgress.findAll({
      where: {
        learnerId: { [Op.in]: classmates.map(c => c.id) },
        term, academicYear,
      },
      attributes: ['learnerId', 'subjectId'],
      raw: true,
    });
    const recordedSet = new Set(recorded.map(r => `${r.learnerId}-${r.subjectId}`));
    const missingCount = expectedPairs.filter(k => !recordedSet.has(k)).length;

    if (missingCount > 0) {
      return res.status(409).json(fail(
        `Term ${term} ${academicYear} marks aren't finalised for ${learner.classroom?.name || 'this class'} yet — ${missingCount} mark${missingCount === 1 ? '' : 's'} still outstanding. The class teacher will release the report once all marks are in.`,
        'MARKS_NOT_FINALIZED',
        { missingCount, classroomId: learner.classroomId, classroomName: learner.classroom?.name }
      ));
    }

    // Pull this learner's marks for the term
    const marks = await AcademicProgress.findAll({
      where: { learnerId: learner.id, term, academicYear },
      include: [{ model: Subject, attributes: ['id', 'name', 'code', 'phase'] }],
      order: [[Subject, 'name', 'ASC']],
    });

    const filePath = await generateReportCardPdf({
      learner, marks, term, academicYear,
      classroom: learner.classroom,
      classTeacher: learner.classroom?.classTeacher,
    });

    return res.download(filePath, `report-${learner.learnerCode}-T${term}-${academicYear}.pdf`);
  } catch (err) {
    return next(err);
  }
}
