import { Op } from 'sequelize';
import { Meeting, User, Learner, Classroom, Notification } from '../models/index.js';
import { ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';
import { emailService } from '../services/emailService.js';

export async function requestMeeting(req, res, next) {
  try {
    // Accept both canonical and friendly field names.
    const teacherUserId = req.body?.teacherUserId ?? req.body?.teacherId;
    const topic         = req.body?.topic         ?? req.body?.subject;
    const parentNote    = req.body?.parentNote    ?? req.body?.message;
    const { learnerId, proposedDate, meetingType, location } = req.body;

    if (!teacherUserId) return res.status(400).json(fail('teacherUserId (or teacherId) is required', 'MISSING_TEACHER'));
    if (!learnerId)     return res.status(400).json(fail('learnerId is required', 'MISSING_LEARNER'));
    if (!topic || String(topic).trim().length < 2) return res.status(400).json(fail('A topic is required', 'MISSING_TOPIC'));
    if (!proposedDate)  return res.status(400).json(fail('proposedDate is required', 'MISSING_DATE'));

    const learner = await Learner.findByPk(learnerId, {
      include: [{ model: Classroom, as: 'classroom' }],
    });
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));
    if (learner.parentUserId !== req.user.id) {
      return res.status(403).json(fail('You can only request meetings about your own children', 'FORBIDDEN'));
    }

    const teacher = await User.findByPk(teacherUserId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(400).json(fail('Invalid teacher selected', 'INVALID_TEACHER'));
    }

    // Strict rule: a parent can only request a meeting with the class teacher
    // of their child's classroom.  Other teachers (subject teachers etc.) are
    // out of scope for this self-service flow — admin can be involved instead.
    if (!learner.classroom || learner.classroom.classTeacherId !== teacher.id) {
      return res.status(403).json(fail(
        'You can only request a meeting with your child\'s class teacher.',
        'NOT_CLASS_TEACHER'
      ));
    }

    const meeting = await Meeting.create({
      parentUserId: req.user.id,
      teacherUserId,
      learnerId,
      proposedDate,
      topic: String(topic).trim(),
      parentNote: parentNote ? String(parentNote).trim() : null,
      meetingType: meetingType || 'IN_PERSON',
      location: location || null,
      status: 'PENDING',
    });

    await Notification.create({
      recipientUserId: teacherUserId,
      type: 'MEETING_REQUESTED',
      title: 'New meeting request',
      body: `${req.user.firstName} ${req.user.lastName} requested a meeting about ${learner.firstName} ${learner.lastName}.`,
      link: `/teacher/meetings`,
    });

    return res.status(201).json(ok(meeting, 'Meeting requested'));
  } catch (err) {
    return next(err);
  }
}

export async function listMeetings(req, res, next) {
  try {
    const { status } = req.query;
    const { page, limit, offset } = paginate(req.query);
    const where = {};
    if (status) where.status = status;

    if (req.user.role === 'parent') where.parentUserId = req.user.id;
    if (req.user.role === 'teacher') where.teacherUserId = req.user.id;

    const { rows, count } = await Meeting.findAndCountAll({
      where,
      include: [
        { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        { model: User, as: 'teacher', attributes: ['id', 'firstName', 'lastName', 'email'] },
        { model: Learner, as: 'learner', attributes: ['id', 'firstName', 'lastName', 'learnerCode', 'grade'] },
      ],
      order: [['proposedDate', 'ASC']],
      offset,
      limit,
    });

    return res.json(ok({ meetings: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Meetings'));
  } catch (err) {
    return next(err);
  }
}

export async function approveMeeting(req, res, next) {
  try {
    const { confirmedDate, teacherNote } = req.body;
    const meeting = await Meeting.findByPk(req.params.id, {
      include: [
        { model: User, as: 'parent' },
        { model: Learner, as: 'learner' },
      ],
    });
    if (!meeting) return res.status(404).json(fail('Meeting not found', 'NOT_FOUND'));
    if (meeting.teacherUserId !== req.user.id) {
      return res.status(403).json(fail('Only the assigned teacher can approve', 'FORBIDDEN'));
    }
    if (meeting.status !== 'PENDING') {
      return res.status(400).json(fail(`Meeting is already ${meeting.status}`, 'INVALID_STATE'));
    }

    meeting.status = 'APPROVED';
    meeting.confirmedDate = confirmedDate || meeting.proposedDate;
    if (teacherNote) meeting.teacherNote = teacherNote;
    await meeting.save();

    emailService.meetingApproved(
      meeting.parent.email,
      meeting.parent.firstName,
      `${req.user.firstName} ${req.user.lastName}`,
      `${meeting.learner.firstName} ${meeting.learner.lastName}`,
      meeting.confirmedDate
    ).catch(() => {});

    await Notification.create({
      recipientUserId: meeting.parentUserId,
      type: 'MEETING_APPROVED',
      title: 'Meeting confirmed',
      body: `Confirmed for ${new Date(meeting.confirmedDate).toLocaleString('en-ZA')}`,
      link: `/parent/meetings`,
    });

    return res.json(ok(meeting, 'Meeting approved'));
  } catch (err) {
    return next(err);
  }
}

export async function rejectMeeting(req, res, next) {
  try {
    const { teacherNote } = req.body;
    const meeting = await Meeting.findByPk(req.params.id, {
      include: [
        { model: User, as: 'parent' },
        { model: Learner, as: 'learner' },
      ],
    });
    if (!meeting) return res.status(404).json(fail('Meeting not found', 'NOT_FOUND'));
    if (meeting.teacherUserId !== req.user.id) {
      return res.status(403).json(fail('Only the assigned teacher can reject', 'FORBIDDEN'));
    }
    if (meeting.status !== 'PENDING') {
      return res.status(400).json(fail(`Meeting is already ${meeting.status}`, 'INVALID_STATE'));
    }

    meeting.status = 'REJECTED';
    meeting.teacherNote = teacherNote || null;
    await meeting.save();

    emailService.meetingRejected(
      meeting.parent.email,
      meeting.parent.firstName,
      `${req.user.firstName} ${req.user.lastName}`,
      `${meeting.learner.firstName} ${meeting.learner.lastName}`,
      teacherNote
    ).catch(() => {});

    await Notification.create({
      recipientUserId: meeting.parentUserId,
      type: 'MEETING_REJECTED',
      title: 'Meeting request declined',
      body: teacherNote || 'Please propose another time.',
      link: `/parent/meetings`,
    });

    return res.json(ok(meeting, 'Meeting rejected'));
  } catch (err) {
    return next(err);
  }
}
