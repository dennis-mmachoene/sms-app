import { Op, fn, col } from 'sequelize';
import {
  Classroom, User, Learner, Subject, TeacherSubject, sequelize,
} from '../models/index.js';
import { ok, fail } from '../utils/helpers.js';
import { streamSignature, findStreamBySignature, FET_STREAMS } from '../config/curriculum.js';

/**
 * GET /api/classrooms?grade=&academicYear=
 *
 * Returns all classrooms, with the class teacher and an enrolment count.
 * Admin and teacher roles can both call this — teachers might want to see the
 * roster of classes they're allocated to.  Parents have no business here.
 */
export async function listClassrooms(req, res, next) {
  try {
    const { grade, academicYear = new Date().getFullYear() } = req.query;
    const where = { academicYear };
    if (grade) where.grade = grade;

    const classrooms = await Classroom.findAll({
      where,
      include: [
        { model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName', 'email', 'staffNumber'] },
      ],
      order: [['grade', 'ASC'], ['name', 'ASC']],
    });

    // Enrolment counts in one query
    const counts = await Learner.findAll({
      where: { status: 'ACTIVE' },
      attributes: ['classroomId', [fn('COUNT', col('id')), 'enrolled']],
      group: ['classroomId'],
      raw: true,
    });
    const countMap = new Map(counts.map(c => [c.classroomId, parseInt(c.enrolled, 10)]));

    const result = classrooms.map(c => {
      const j = c.toJSON();
      return {
        ...j,
        enrolled: countMap.get(c.id) || 0,
        stream: findStreamBySignature(c.streamSignature),
      };
    });

    return res.json(ok(result, 'Classrooms'));
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/classrooms/:id — full detail including learners and teacher
 * assignments for the classroom.
 */
export async function getClassroom(req, res, next) {
  try {
    const classroom = await Classroom.findByPk(req.params.id, {
      include: [
        { model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName', 'email', 'staffNumber'] },
        {
          model: Learner, as: 'learners',
          where: { status: 'ACTIVE' }, required: false,
          attributes: ['id', 'firstName', 'lastName', 'learnerCode', 'gender'],
          include: [{ model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'phone', 'email'] }],
        },
      ],
    });
    if (!classroom) return res.status(404).json(fail('Classroom not found', 'NOT_FOUND'));

    const assignments = await TeacherSubject.findAll({
      where: { classroomId: classroom.id, academicYear: classroom.academicYear },
      include: [
        { model: User, as: 'teacher', attributes: ['id', 'firstName', 'lastName', 'email', 'staffNumber'] },
        { model: Subject, attributes: ['id', 'name', 'code', 'phase'] },
      ],
      order: [[Subject, 'name', 'ASC']],
    });

    const j = classroom.toJSON();
    return res.json(ok({
      ...j,
      stream: findStreamBySignature(classroom.streamSignature),
      learners: j.learners || [],
      enrolled: (j.learners || []).length,
      teacherAssignments: assignments,
    }, 'Classroom detail'));
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/classrooms — create a classroom.
 *
 * For FET grades the body must include either `streamCode` (one of the
 * canonical FET_STREAMS — A/B/C/D) or an explicit `(mathsOption, electives)`.
 *
 * If `isOverflow` is true, the user must hold the principal flag.  This is
 * how the school controls capacity expansion: any admin can add a *new*
 * classroom, but additional classrooms beyond the original layout require
 * the principal's authorisation.
 */
export async function createClassroom(req, res, next) {
  try {
    const {
      name, grade, capacity = 40, classTeacherId, academicYear = new Date().getFullYear(),
      streamCode, mathsOption, electives, isOverflow = false,
    } = req.body;

    if (!name)  return res.status(400).json(fail('name is required', 'MISSING_NAME'));
    if (!grade) return res.status(400).json(fail('grade is required', 'MISSING_GRADE'));

    const gradeNum = parseInt(grade, 10);
    if (gradeNum < 8 || gradeNum > 12) {
      return res.status(400).json(fail('grade must be 8–12', 'INVALID_GRADE'));
    }

    if (isOverflow && !req.user.isPrincipal) {
      return res.status(403).json(fail('Only the principal can authorise an overflow classroom', 'PRINCIPAL_ONLY'));
    }

    // Resolve stream signature for FET
    let signature = null;
    if (gradeNum >= 10) {
      if (streamCode) {
        const stream = FET_STREAMS.find(s => s.code === streamCode);
        if (!stream) return res.status(400).json(fail(`Unknown streamCode "${streamCode}"`, 'INVALID_STREAM'));
        signature = streamSignature(stream.maths, stream.electives);
      } else if (mathsOption && Array.isArray(electives) && electives.length === 3) {
        signature = streamSignature(mathsOption, electives);
      } else {
        return res.status(400).json(fail('FET classrooms require either streamCode or (mathsOption + 3 electives)', 'MISSING_STREAM'));
      }
    }

    // Verify class teacher (if supplied) is an active teacher
    if (classTeacherId) {
      const t = await User.findByPk(classTeacherId);
      if (!t || t.role !== 'teacher' || !t.isActive) {
        return res.status(400).json(fail('classTeacherId must be an active teacher', 'INVALID_TEACHER'));
      }
    }

    const classroom = await Classroom.create({
      name: name.trim(),
      grade: gradeNum,
      academicYear,
      classTeacherId: classTeacherId || null,
      capacity: parseInt(capacity, 10) || 40,
      streamSignature: signature,
      isOverflow: !!isOverflow,
    });

    return res.status(201).json(ok({
      ...classroom.toJSON(),
      stream: findStreamBySignature(classroom.streamSignature),
    }, 'Classroom created'));
  } catch (err) {
    if (err?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json(fail('A classroom with this name and academic year already exists', 'DUPLICATE_NAME'));
    }
    return next(err);
  }
}

/**
 * PATCH /api/classrooms/:id — update name, capacity, classTeacher.
 * Stream signature is intentionally NOT editable — moving learners between
 * streams must happen via per-learner reassignment.
 */
export async function updateClassroom(req, res, next) {
  try {
    const classroom = await Classroom.findByPk(req.params.id);
    if (!classroom) return res.status(404).json(fail('Classroom not found', 'NOT_FOUND'));

    const { name, capacity, classTeacherId } = req.body;
    if (name !== undefined) classroom.name = String(name).trim();
    if (capacity !== undefined) {
      const c = parseInt(capacity, 10);
      if (Number.isNaN(c) || c < 1) return res.status(400).json(fail('capacity must be a positive integer', 'INVALID_CAPACITY'));
      classroom.capacity = c;
    }
    if (classTeacherId !== undefined) {
      if (classTeacherId === null || classTeacherId === '') {
        classroom.classTeacherId = null;
      } else {
        const t = await User.findByPk(classTeacherId);
        if (!t || t.role !== 'teacher' || !t.isActive) {
          return res.status(400).json(fail('classTeacherId must be an active teacher', 'INVALID_TEACHER'));
        }
        classroom.classTeacherId = classTeacherId;
      }
    }

    await classroom.save();
    return res.json(ok(classroom.toJSON(), 'Classroom updated'));
  } catch (err) {
    return next(err);
  }
}

/** DELETE /api/classrooms/:id — only allowed if no active learners are assigned. */
export async function deleteClassroom(req, res, next) {
  try {
    const classroom = await Classroom.findByPk(req.params.id);
    if (!classroom) return res.status(404).json(fail('Classroom not found', 'NOT_FOUND'));

    const enrolled = await Learner.count({ where: { classroomId: classroom.id, status: 'ACTIVE' } });
    if (enrolled > 0) {
      return res.status(409).json(fail(
        `Cannot delete classroom — ${enrolled} active learner${enrolled === 1 ? '' : 's'} still assigned. Reassign them first.`,
        'CLASSROOM_OCCUPIED'
      ));
    }

    // Remove teacher-subject rows for this classroom
    await TeacherSubject.destroy({ where: { classroomId: classroom.id } });
    await classroom.destroy();
    return res.json(ok(null, 'Classroom deleted'));
  } catch (err) {
    return next(err);
  }
}

// ─── Teacher-subject assignments scoped to a classroom ─────────────

/**
 * POST /api/classrooms/:id/teacher-assignments
 *   body: { teacherId, subjectId }
 *
 * Creates a (teacher, subject, classroom) row.  The grade and academicYear
 * are inferred from the classroom.
 */
export async function addTeacherAssignment(req, res, next) {
  try {
    const classroom = await Classroom.findByPk(req.params.id);
    if (!classroom) return res.status(404).json(fail('Classroom not found', 'NOT_FOUND'));

    const { teacherId, subjectId } = req.body;
    if (!teacherId || !subjectId) {
      return res.status(400).json(fail('teacherId and subjectId are required', 'MISSING_PARAMS'));
    }

    const teacher = await User.findByPk(teacherId);
    if (!teacher || teacher.role !== 'teacher' || !teacher.isActive) {
      return res.status(400).json(fail('teacherId must be an active teacher', 'INVALID_TEACHER'));
    }
    const subject = await Subject.findByPk(subjectId);
    if (!subject) return res.status(400).json(fail('Unknown subject', 'INVALID_SUBJECT'));

    try {
      const row = await TeacherSubject.create({
        teacherId, subjectId,
        classroomId: classroom.id,
        grade: classroom.grade,
        academicYear: classroom.academicYear,
      });
      const full = await TeacherSubject.findByPk(row.id, {
        include: [
          { model: User, as: 'teacher', attributes: ['id', 'firstName', 'lastName', 'email'] },
          { model: Subject, attributes: ['id', 'name', 'code'] },
        ],
      });
      return res.status(201).json(ok(full, 'Assignment added'));
    } catch (e) {
      if (e?.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json(fail('That teacher is already assigned to this subject in this class', 'DUPLICATE_ASSIGNMENT'));
      }
      throw e;
    }
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/classrooms/:classroomId/teacher-assignments/:assignmentId
 */
export async function removeTeacherAssignment(req, res, next) {
  try {
    const { classroomId, assignmentId } = req.params;
    const row = await TeacherSubject.findByPk(assignmentId);
    if (!row || String(row.classroomId) !== String(classroomId)) {
      return res.status(404).json(fail('Assignment not found', 'NOT_FOUND'));
    }
    await row.destroy();
    return res.json(ok(null, 'Assignment removed'));
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/learners/:id/classroom — admin moves a learner between classes.
 * Lives here rather than on learnerController because the validation needed
 * (capacity check + stream-signature compatibility) belongs to the classroom
 * domain.
 */
export async function reassignLearner(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const learner = await Learner.findByPk(req.params.id, { transaction: t });
    if (!learner) {
      await t.rollback();
      return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));
    }
    const { classroomId } = req.body;
    if (!classroomId) {
      await t.rollback();
      return res.status(400).json(fail('classroomId is required', 'MISSING_CLASSROOM'));
    }
    const classroom = await Classroom.findByPk(classroomId, { transaction: t });
    if (!classroom) {
      await t.rollback();
      return res.status(404).json(fail('Classroom not found', 'NOT_FOUND'));
    }
    if (classroom.grade !== learner.grade) {
      await t.rollback();
      return res.status(400).json(fail('Classroom grade does not match learner grade', 'GRADE_MISMATCH'));
    }
    // FET stream-signature must match learner's combination
    const isFET = learner.grade >= 10;
    if (isFET) {
      const sig = streamSignature(learner.mathsOption, learner.electives);
      if (sig !== classroom.streamSignature) {
        await t.rollback();
        return res.status(400).json(fail('Learner\'s subject combination does not match this classroom\'s stream', 'STREAM_MISMATCH'));
      }
    }
    // Capacity check
    const enrolled = await Learner.count({
      where: { classroomId: classroom.id, status: 'ACTIVE', id: { [Op.ne]: learner.id } },
      transaction: t,
    });
    if (enrolled >= classroom.capacity) {
      await t.rollback();
      return res.status(409).json(fail('Target classroom is at capacity', 'NO_CAPACITY'));
    }

    learner.classroomId = classroom.id;
    await learner.save({ transaction: t });
    await t.commit();
    return res.json(ok(learner.toJSON(), 'Learner reassigned'));
  } catch (err) {
    await t.rollback();
    return next(err);
  }
}
