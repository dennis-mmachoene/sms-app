import path from 'path';
import fs from 'fs';
import { Op } from 'sequelize';
import { Payment, User, Learner, TripLearner, Notification } from '../models/index.js';
import { ok, fail, paginate, buildPaginationMeta } from '../utils/helpers.js';
import {
  generatePaymentReference,
  initiateMockPayment,
  scheduleMockWebhook,
  generateReceiptPdf,
} from '../services/paymentService.js';
import { emailService } from '../services/emailService.js';

const PAYMENT_TYPE_ENUM = ['SCHOOL_FEES', 'TRIP', 'UNIFORM', 'BOOKS', 'OTHER'];

/**
 * Normalise a payment type from any reasonable client casing into the canonical
 * enum used by the database.  Accepts:
 *   'school_fees', 'School Fees', 'SCHOOL_FEES'  → 'SCHOOL_FEES'
 *   'textbooks', 'books', 'BOOKS'                 → 'BOOKS'
 */
function normalisePaymentType(input) {
  if (!input) return null;
  const upper = String(input).trim().toUpperCase().replace(/\s+/g, '_').replace(/-/g, '_');
  // Friendly aliases
  const aliasMap = {
    TEXTBOOKS: 'BOOKS',
    TEXTBOOK: 'BOOKS',
    SUPPLIES: 'BOOKS',
    FEES: 'SCHOOL_FEES',
    SCHOOLFEES: 'SCHOOL_FEES',
    EXCURSION: 'TRIP',
    TRIPS: 'TRIP',
  };
  const candidate = aliasMap[upper] || upper;
  return PAYMENT_TYPE_ENUM.includes(candidate) ? candidate : null;
}

export async function initiatePayment(req, res, next) {
  try {
    // Accept both `type` and `paymentType` from the client.
    const rawType = req.body?.type ?? req.body?.paymentType;
    const { learnerId, amount, description, tripId } = req.body;

    if (req.user.role !== 'parent') {
      return res.status(403).json(fail('Only parents can initiate payments', 'FORBIDDEN'));
    }
    const numAmount = parseFloat(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json(fail('Amount must be greater than zero', 'INVALID_AMOUNT'));
    }
    const type = normalisePaymentType(rawType);
    if (!type) {
      return res.status(400).json(fail(
        `Unknown payment type "${rawType}". Expected one of: ${PAYMENT_TYPE_ENUM.join(', ')}`,
        'INVALID_TYPE'
      ));
    }

    if (learnerId) {
      const learner = await Learner.findByPk(learnerId);
      if (!learner) return res.status(404).json(fail('Learner not found', 'NOT_FOUND'));
      if (learner.parentUserId !== req.user.id) {
        return res.status(403).json(fail('You can only pay for your own children', 'FORBIDDEN'));
      }
    }

    const reference = generatePaymentReference();
    const payment = await Payment.create({
      reference,
      parentUserId: req.user.id,
      learnerId: learnerId || null,
      tripId: tripId || null,
      type,
      description: description || null,
      amount: numAmount,
      status: 'PENDING',
      gatewayName: 'MOCK_GATEWAY',
    });

    const gw = initiateMockPayment(payment);
    payment.gatewayRef = gw.gatewayRef;
    await payment.save();

    // Schedule webhook callback
    scheduleMockWebhook(payment.id, async (result) => {
      try {
        const p = await Payment.findByPk(result.paymentId);
        if (!p) return;
        p.status = result.status;
        p.failureReason = result.failureReason;
        if (result.status === 'PAID') {
          p.paidAt = new Date();
          // Generate PDF receipt
          const parent = await User.findByPk(p.parentUserId);
          const learner = p.learnerId ? await Learner.findByPk(p.learnerId) : null;
          const receiptPath = await generateReceiptPdf(p, parent, learner);
          p.receiptPath = path.basename(receiptPath);

          // Link to trip if applicable
          if (p.tripId && p.learnerId) {
            await TripLearner.update(
              { paymentId: p.id },
              { where: { tripId: p.tripId, learnerId: p.learnerId } }
            );
          }

          emailService.paymentReceipt(parent.email, parent.firstName, p).catch(() => {});
          await Notification.create({
            recipientUserId: p.parentUserId,
            type: 'PAYMENT_PAID',
            title: 'Payment successful',
            body: `Receipt ${p.reference} — R ${Number(p.amount).toFixed(2)}`,
            link: `/parent/payments`,
          });
        } else {
          await Notification.create({
            recipientUserId: p.parentUserId,
            type: 'PAYMENT_FAILED',
            title: 'Payment failed',
            body: result.failureReason || 'Please retry.',
            link: `/parent/payments`,
          });
        }
        await p.save();
      } catch (e) {
        console.error('Mock webhook handling failed:', e);
      }
    });

    return res.status(201).json(ok({ payment, gateway: gw }, 'Payment initiated'));
  } catch (err) {
    return next(err);
  }
}

/** Real gateways post here. We accept it but mock flow auto-fires already. */
export async function paymentWebhook(req, res, next) {
  try {
    const { reference, status, gatewayRef, failureReason } = req.body;
    const payment = await Payment.findOne({ where: { reference } });
    if (!payment) return res.status(404).json(fail('Payment not found', 'NOT_FOUND'));

    payment.status = status === 'PAID' ? 'PAID' : 'FAILED';
    payment.gatewayRef = gatewayRef || payment.gatewayRef;
    payment.failureReason = failureReason || null;
    if (payment.status === 'PAID') payment.paidAt = new Date();
    await payment.save();

    return res.json(ok(payment, 'Webhook processed'));
  } catch (err) {
    return next(err);
  }
}

export async function paymentHistory(req, res, next) {
  try {
    const { userId } = req.params;
    const { status, type } = req.query;
    const { page, limit, offset } = paginate(req.query);

    if (req.user.role === 'parent' && parseInt(userId, 10) !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }

    const where = { parentUserId: userId };
    if (status) where.status = status;
    if (type) where.type = type;

    const { rows, count } = await Payment.findAndCountAll({
      where,
      include: [{ model: Learner, as: 'learner', attributes: ['id', 'firstName', 'lastName', 'learnerCode'] }],
      order: [['createdAt', 'DESC']],
      offset,
      limit,
    });

    return res.json(ok({ payments: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Payment history'));
  } catch (err) {
    return next(err);
  }
}

export async function listAllPayments(req, res, next) {
  try {
    const { status, type, search, dateFrom, dateTo } = req.query;
    const { page, limit, offset } = paginate(req.query);
    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt[Op.gte] = new Date(dateFrom);
      if (dateTo) where.createdAt[Op.lte] = new Date(dateTo);
    }
    const include = [
      { model: User, as: 'parent', attributes: ['id', 'firstName', 'lastName', 'email'] },
      { model: Learner, as: 'learner', attributes: ['id', 'firstName', 'lastName', 'learnerCode'] },
    ];
    if (search) {
      where[Op.or] = [
        { reference: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    const { rows, count } = await Payment.findAndCountAll({ where, include, order: [['createdAt', 'DESC']], offset, limit });
    return res.json(ok({ payments: rows, pagination: buildPaginationMeta(count, page, limit) }, 'Payments fetched'));
  } catch (err) {
    return next(err);
  }
}

export async function downloadReceipt(req, res, next) {
  try {
    const { paymentId } = req.params;
    const payment = await Payment.findByPk(paymentId, {
      include: [
        { model: User, as: 'parent' },
        { model: Learner, as: 'learner' },
      ],
    });
    if (!payment) return res.status(404).json(fail('Payment not found', 'NOT_FOUND'));
    if (req.user.role === 'parent' && payment.parentUserId !== req.user.id) {
      return res.status(403).json(fail('Forbidden', 'FORBIDDEN'));
    }
    if (payment.status !== 'PAID') {
      return res.status(400).json(fail('Receipt only available for paid payments', 'NOT_PAID'));
    }

    let receiptPath = payment.receiptPath
      ? path.join(process.env.UPLOAD_DIR || 'uploads', payment.receiptPath)
      : null;
    if (!receiptPath || !fs.existsSync(receiptPath)) {
      // Regenerate
      receiptPath = await generateReceiptPdf(payment, payment.parent, payment.learner);
      payment.receiptPath = path.basename(receiptPath);
      await payment.save();
    }
    return res.download(receiptPath, `receipt-${payment.reference}.pdf`);
  } catch (err) {
    return next(err);
  }
}
