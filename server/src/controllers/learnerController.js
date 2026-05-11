import { Op } from 'sequelize';
import {
  Learner,
  User,
  Classroom,
  Subject,
  LearnerSubject,
  AcademicProgress,
  TeacherSubject,
  sequelize,
} from '../models/index.js';
import { ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';

export async function listLearners(req, res, next) {
  try {
    const { search, grade, status, classroomId } = req.query;
    const { page, limit, offset } = paginate(req.query);
    const where = {};
    if (status) where.status = status;
    if (grade) where.grade = grade;
    if (classroomId) where.classroomId = classroomId;
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { learnerCode: { [Op.like]: `%${search}%` } },
        { saIdNumber: { [Op.like]: `%${search}%` } },
      ];
    }

    // Parents only see their own children
    if (req.user.role === 'parent') where.parentUserId = req.user.id;

    // Teachers: scope to learners in subjects they teach OR classes they teach
    if (req.user.role === 'teacher') {
      const academicYear = new Date().getFullYear();
      const teaching = await TeacherSubject.findAll({
        where: { teacherId: req.user.id, academicYear },
        attributes: ['subjectId', 'grade'],
      });
      const formClasses = await Classroom.findAll({
        where: { classTeacherId: req.user.id, academicYear },
        attributes: ['id'],
      });
      const grades = [...new Set(teaching.map(t => t.grade))];
      const formClassIds = formClasses.map(c => c.id);

      const teacherScope = [];
      if (grades.length) teacherScope.push({ grade: { [Op.in]: grades } });
      if (formClassIds.length) teacherScope.push({ classroomId: { [Op.in]: formClassIds } });
      if (teacherScope.length === 0) {
        return res.json(ok({ learners: [], pagination: buildPaginationMeta(0, page, limit) }, 'No assigned learners'));
      }
      where[Op.and] = where[Op.and] || [];
      where[Op.and].push({ [Op.or]: teacherScope });
    }

    const { rows, count } = await Learner.findAndCountAll({
      where,
      include: [
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: Classroom, as: 'classroom', include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName'] }] },
      ],
      order: [['lastName', 'ASC'], ['firstName', 'ASC']],
      offset,
      limit,
    });

    return res.json(ok({ learners: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Learners fetched'));
  } catch (err) {
    return next(err);
  }
}

export async function getLearner(req, res, next) {
  try {
    const learner = await Learner.findByPk(req.params.id, {
      include: [
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: Classroom, as: 'classroom', include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName'] }] },
        { model: LearnerSubject, as: 'subjectEnrolments', include: [{ model: Subject }] },
      ],
    });
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));

    if (req.user.role === 'parent' && learner.parentUserId !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }

    return res.json(ok(learner, 'Learner profile'));
  } catch (err) {
    return next(err);
  }
}

export async function updateLearner(req, res, next) {
  try {
    const { firstName, lastName, classroomId, status, notes } = req.body;
    const learner = await Learner.findByPk(req.params.id);
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));

    if (firstName) learner.firstName = firstName;
    if (lastName) learner.lastName = lastName;
    if (classroomId !== undefined) learner.classroomId = classroomId;
    if (status) learner.status = status;
    if (notes !== undefined) learner.notes = notes;
    await learner.save();
    return res.json(ok(learner, 'Learner updated'));
  } catch (err) {
    return next(err);
  }
}

/** GET my children (parent convenience). */
export async function getMyChildren(req, res, next) {
  try {
    const learners = await Learner.findAll({
      where: { parentUserId: req.user.id },
      include: [
        { model: Classroom, as: 'classroom', include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName', 'email'] }] },
      ],
      order: [['firstName', 'ASC']],
    });
    return res.json(ok(learners, 'My children'));
  } catch (err) {
    return next(err);
  }
}
