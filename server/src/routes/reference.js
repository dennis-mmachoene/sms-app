import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { Subject, Classroom, User } from '../models/index.js';
import {
  SUBJECTS_GRADE_8_9, COMPULSORY_FET, FET_MATHS_OPTIONS, FET_ELECTIVES, CAREER_STREAMS,
} from '../config/curriculum.js';
import { ok } from '../utils/helpers.js';

const router = Router();

router.get('/subjects', authenticateToken, async (_req, res, next) => {
  try {
    const subjects = await Subject.findAll({ order: [['name', 'ASC']] });
    return res.json(ok(subjects));
  } catch (e) { next(e); }
});

router.get('/classrooms', authenticateToken, async (_req, res, next) => {
  try {
    const classrooms = await Classroom.findAll({
      include: [{ model: User, as: 'classTeacher', attributes: ['id', 'firstName', 'lastName'] }],
      order: [['grade', 'ASC'], ['name', 'ASC']],
    });
    return res.json(ok(classrooms));
  } catch (e) { next(e); }
});

router.get('/curriculum', (_req, res) => {
  res.json(ok({
    seniorPhase: SUBJECTS_GRADE_8_9,
    fetCompulsory: COMPULSORY_FET,
    fetMaths: FET_MATHS_OPTIONS,
    fetElectives: FET_ELECTIVES,
    careerStreams: CAREER_STREAMS,
  }));
});

export default router;
