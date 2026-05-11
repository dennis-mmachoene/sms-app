import bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import { User, Learner, Subject, TeacherSubject, Classroom } from '../models/index.js';
import { ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';
import { validateSAID } from '../utils/saIdValidator.js';

export async function createUser(req, res, next) {
  try {
    const {
      email, password, firstName, lastName, phone, role,
      saIdNumber, staffNumber, qualifications, isPrincipal,
    } = req.body;
    if (!['teacher', 'admin'].includes(role)) {
      return res.status(400).json(fail('Only teacher/admin can be created here', 'INVALID_ROLE'));
    }
    if (saIdNumber) {
      const sa = validateSAID(saIdNumber);
      if (!sa.valid) return res.status(400).json(fail(`Invalid SA ID: ${sa.reason}`, 'INVALID_SA_ID'));
    }

    const existing = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json(fail('Email already in use', 'EMAIL_EXISTS'));

    // Only an existing principal can mint another principal.  This prevents
    // any admin from elevating themselves.
    let principalFlag = false;
    if (role === 'admin' && isPrincipal) {
      if (!req.user?.isPrincipal) {
        return res.status(403).json(fail('Only the principal can create another principal account', 'PRINCIPAL_ONLY'));
      }
      principalFlag = true;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash, firstName, lastName,
      phone: phone || null, role,
      saIdNumber: saIdNumber || null,
      staffNumber: staffNumber || null,
      qualifications: qualifications || null,
      isPrincipal: principalFlag,
      isActive: true, isEmailVerified: true,
    });

    return res.status(201).json(ok({
      id: user.id, email: user.email, role: user.role,
      firstName: user.firstName, lastName: user.lastName,
      isPrincipal: user.isPrincipal,
    }, 'User created'));
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { role, search, isActive } = req.query;
    const { page, limit, offset } = paginate(req.query);
    const where = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ];
    }
    const { rows, count } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['passwordHash', 'emailVerificationToken'] },
      order: [['lastName', 'ASC']],
      offset, limit,
    });
    return res.json(ok({ users: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Users'));
  } catch (err) {
    return next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json(fail('User not found', 'NOT_FOUND'));

    const allowed = ['firstName', 'lastName', 'phone', 'isActive', 'qualifications', 'staffNumber'];
    for (const k of allowed) if (req.body[k] !== undefined) user[k] = req.body[k];

    // Principal flag can only be toggled by an existing principal.
    if (req.body.isPrincipal !== undefined) {
      if (!req.user?.isPrincipal) {
        return res.status(403).json(fail('Only the principal can change the principal flag', 'PRINCIPAL_ONLY'));
      }
      if (user.role !== 'admin') {
        return res.status(400).json(fail('Only admin users can hold the principal flag', 'INVALID_TARGET'));
      }
      user.isPrincipal = !!req.body.isPrincipal;
    }

    if (req.body.password) user.passwordHash = await bcrypt.hash(req.body.password, 12);

    await user.save();
    return res.json(ok({
      id: user.id, email: user.email, role: user.role,
      firstName: user.firstName, lastName: user.lastName,
      isActive: user.isActive, isPrincipal: user.isPrincipal,
    }, 'User updated'));
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/users/teachers — quick list of active teachers, with their subject
 * assignments and form classes.  Used by admin pages.  Parents should use
 * /api/users/my-class-teachers instead (filtered list).
 */
export async function listTeachers(_req, res, next) {
  try {
    const teachers = await User.findAll({
      where: { role: 'teacher', isActive: true },
      attributes: ['id', 'firstName', 'lastName', 'email', 'staffNumber', 'qualifications'],
      include: [
        {
          model: TeacherSubject, as: 'teachingAssignments',
          include: [
            { model: Subject, attributes: ['id', 'name', 'code'] },
            // classroomId is on the row itself; we surface it as a nested object too
          ],
        },
        { model: Classroom, as: 'formClasses', attributes: ['id', 'name', 'grade', 'streamSignature'] },
      ],
      order: [['lastName', 'ASC']],
    });
    return res.json(ok(teachers, 'Teachers'));
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/users/my-class-teachers — for parents only.
 *
 * Returns a list of (teacher, learner) pairs — one entry per child the parent
 * has, capturing that child's class teacher.  This is the only set of teachers
 * a parent is allowed to request a meeting with.
 */
export async function listMyClassTeachers(req, res, next) {
  try {
    const learners = await Learner.findAll({
      where: { parentUserId: req.user.id, status: 'ACTIVE' },
      include: [{
        model: Classroom, as: 'classroom',
        include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName', 'email', 'staffNumber'] }],
      }],
      order: [['firstName', 'ASC']],
    });

    const result = [];
    for (const l of learners) {
      const ct = l.classroom?.classTeacher;
      if (!ct) continue;
      result.push({
        learner: {
          id: l.id,
          firstName: l.firstName,
          lastName: l.lastName,
          grade: l.grade,
          learnerCode: l.learnerCode,
          classroomName: l.classroom.name,
        },
        teacher: {
          id: ct.id,
          firstName: ct.firstName,
          lastName: ct.lastName,
          email: ct.email,
          staffNumber: ct.staffNumber,
        },
      });
    }
    return res.json(ok(result, 'Class teachers'));
  } catch (err) {
    return next(err);
  }
}
