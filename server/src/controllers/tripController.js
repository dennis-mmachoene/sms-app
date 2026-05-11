import { Op } from 'sequelize';
import {
  Trip, TripLearner, Learner, User, Payment, Notification, sequelize,
} from '../models/index.js';
import { ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';
import { emailService } from '../services/emailService.js';

export async function createTrip(req, res, next) {
  try {
    const {
      name, description, venue, tripDate, departureTime, returnTime,
      cost, capacity, coordinatorTeacherId, targetGrades,
    } = req.body;

    console.log(JSON.stringify(req.body, null, 2));

    const teacher = await User.findByPk(coordinatorTeacherId);
    if (!teacher || teacher.role !== 'teacher') {
      console.warn(`Invalid coordinatorTeacherId ${coordinatorTeacherId} for trip creation`);
      return res.status(400).json(fail('Invalid coordinator teacher', 'INVALID_TEACHER'));
    }

    const trip = await Trip.create({
      name, description, venue, tripDate, departureTime, returnTime,
      cost, capacity, coordinatorTeacherId,
      targetGrades: targetGrades || null,
      status: 'OPEN',
    });

    // Notify all parents whose children are in target grades
    const learnerWhere = { status: 'ACTIVE' };
    if (Array.isArray(targetGrades) && targetGrades.length > 0) {
      learnerWhere.grade = { [Op.in]: targetGrades };
    }
    const learners = await Learner.findAll({
      where: learnerWhere,
      include: [{ model: User, as: 'parent', attributes: ['id', 'email', 'firstName'] }],
    });

    const parentIds = new Set();
    for (const l of learners) {
      if (l.parent && !parentIds.has(l.parent.id)) {
        parentIds.add(l.parent.id);
        emailService.tripCreated(l.parent.email, l.parent.firstName, trip.name, trip.tripDate).catch(() => {});
      }
    }
    await Promise.all([...parentIds].map(pid => Notification.create({
      recipientUserId: pid,
      type: 'TRIP_CREATED',
      title: `New trip: ${trip.name}`,
      body: `${new Date(trip.tripDate).toLocaleDateString('en-ZA')} • ${trip.venue}`,
      link: `/parent/trips/${trip.id}`,
    })));

    return res.status(201).json(ok(trip, 'Trip created'));
  } catch (err) {
    return next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const { status } = req.query;
    const { page, limit, offset } = paginate(req.query);
    const where = {};
    if (status) where.status = status;

    const { rows, count } = await Trip.findAndCountAll({
      where,
      include: [
        { model: User, as: 'coordinator', attributes: ['id', 'firstName', 'lastName', 'email'] },
        { model: TripLearner, as: 'assignments', attributes: ['id', 'consentSubmitted', 'attended'] },
      ],
      order: [['tripDate', 'ASC']],
      offset,
      limit,
    });

    const enriched = rows.map(t => {
      const assignments = t.assignments || [];
      return {
        ...t.toJSON(),
        stats: {
          assigned: assignments.length,
          consented: assignments.filter(a => a.consentSubmitted).length,
          present: assignments.filter(a => a.attended === 'PRESENT').length,
        },
      };
    });

    return res.json(ok({ trips: enriched, pagination: buildPaginationMeta(count, page, limit) }, 'Trips'));
  } catch (err) {
    return next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await Trip.findByPk(req.params.id, {
      include: [
        { model: User, as: 'coordinator', attributes: ['id', 'firstName', 'lastName', 'email'] },
        {
          model: TripLearner,
          as: 'assignments',
          include: [
            { model: Learner, as: 'learner', attributes: ['id', 'firstName', 'lastName', 'learnerCode', 'grade'] },
            { model: Payment, as: 'payment', attributes: ['id', 'reference', 'status', 'amount'] },
          ],
        },
      ],
    });
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));
    return res.json(ok(trip, 'Trip detail'));
  } catch (err) {
    return next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));

    const allowed = ['name', 'description', 'venue', 'tripDate', 'departureTime', 'returnTime', 'cost', 'capacity', 'coordinatorTeacherId', 'targetGrades', 'status'];
    for (const k of allowed) if (req.body[k] !== undefined) trip[k] = req.body[k];
    await trip.save();
    return res.json(ok(trip, 'Trip updated'));
  } catch (err) {
    return next(err);
  }
}

/** Admin assigns specific learners. Parent self-assigns via consent endpoint. */
export async function assignLearners(req, res, next) {
  try {
    const { learnerIds } = req.body;
    if (!Array.isArray(learnerIds) || learnerIds.length === 0) {
      return res.status(400).json(fail('learnerIds (array) required', 'MISSING_PARAMS'));
    }

    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));

    const created = [];
    for (const learnerId of learnerIds) {
      const [tl, isNew] = await TripLearner.findOrCreate({
        where: { tripId: trip.id, learnerId },
        defaults: { tripId: trip.id, learnerId },
      });
      if (isNew) created.push(tl);
    }
    return res.json(ok({ assigned: created.length }, `${created.length} learner(s) assigned`));
  } catch (err) {
    return next(err);
  }
}

/** Parent submits consent for one of their children. */
export async function submitConsent(req, res, next) {
  try {
    const { learnerId } = req.body;
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));

    const learner = await Learner.findByPk(learnerId);
    if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));
    if (learner.parentUserId !== req.user.id) {
      return res.status(403).json(fail('You can only consent for your own children', 'FORBIDDEN'));
    }

    const consentForm = req.file?.filename || null;

    const [tl] = await TripLearner.findOrCreate({
      where: { tripId: trip.id, learnerId },
      defaults: { tripId: trip.id, learnerId },
    });
    tl.consentSubmitted = true;
    tl.consentSubmittedAt = new Date();
    if (consentForm) tl.consentFormPath = consentForm;
    await tl.save();

    return res.json(ok(tl, 'Consent submitted'));
  } catch (err) {
    return next(err);
  }
}

export async function getTripAttendance(req, res, next) {
  try {
    const trip = await Trip.findByPk(req.params.id, {
      include: [
        {
          model: TripLearner, as: 'assignments',
          include: [{ model: Learner, as: 'learner', attributes: ['id', 'firstName', 'lastName', 'learnerCode', 'grade'] }],
        },
      ],
    });
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));
    return res.json(ok(trip, 'Trip attendance'));
  } catch (err) {
    return next(err);
  }
}

export async function markAttendance(req, res, next) {
  try {
    const { records } = req.body; // [{ tripLearnerId, attended: 'PRESENT' | 'ABSENT' }]
    if (!Array.isArray(records)) return res.status(400).json(fail('records (array) required', 'MISSING_PARAMS'));

    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json(fail('Trip not found', 'NOT_FOUND'));

    const t = await sequelize.transaction();
    try {
      for (const r of records) {
        await TripLearner.update(
          {
            attended: r.attended,
            attendanceMarkedByUserId: req.user.id,
            attendanceMarkedAt: new Date(),
          },
          { where: { id: r.tripLearnerId, tripId: trip.id }, transaction: t }
        );
      }
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }

    return res.json(ok({ updated: records.length }, 'Attendance marked'));
  } catch (err) {
    return next(err);
  }
}

/** Trips a parent's children may attend (parent view) */
export async function listTripsForParent(req, res, next) {
  try {
    const myChildren = await Learner.findAll({ where: { parentUserId: req.user.id } });
    const childIds = myChildren.map(c => c.id);

    const allTrips = await Trip.findAll({
      where: { status: { [Op.in]: ['OPEN', 'CLOSED'] } },
      include: [
        { model: User, as: 'coordinator', attributes: ['id', 'firstName', 'lastName'] },
        {
          model: TripLearner, as: 'assignments',
          where: { learnerId: { [Op.in]: childIds.length ? childIds : [0] } },
          required: false,
          include: [{ model: Payment, as: 'payment', attributes: ['id', 'reference', 'status', 'amount'] }],
        },
      ],
      order: [['tripDate', 'ASC']],
    });

    return res.json(ok(allTrips, 'Trips for parent'));
  } catch (err) {
    return next(err);
  }
}
