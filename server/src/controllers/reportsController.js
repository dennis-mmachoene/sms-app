import { Op, fn, col, literal } from 'sequelize';
import ExcelJS from 'exceljs';
import {
  AcademicProgress, Learner, Subject, Payment, Application, Trip, TripLearner, User, Classroom,
} from '../models/index.js';
import { ok } from '../utils/helpers.js';

// ─── JSON endpoints (for the in-app dashboards) ───────────────────────────

export async function academicReport(req, res, next) {
  try {
    const { grade, term, academicYear = new Date().getFullYear() } = req.query;

    const where = { academicYear: parseInt(academicYear, 10) };
    if (term) where.term = term;

    const learnerWhere = grade ? { grade: parseInt(grade, 10) } : {};

    const records = await AcademicProgress.findAll({
      where,
      include: [
        { model: Subject, attributes: ['id', 'name', 'code'] },
        { model: Learner, attributes: ['id', 'firstName', 'lastName', 'grade', 'learnerCode'], where: learnerWhere },
      ],
    });

    const bySubject = {};
    for (const r of records) {
      const key = r.Subject.name;
      bySubject[key] ??= { subject: key, count: 0, total: 0, distribution: { fail: 0, pass: 0, merit: 0, distinction: 0 } };
      bySubject[key].count += 1;
      bySubject[key].total += parseFloat(r.mark);
      const m = parseFloat(r.mark);
      if (m < 50) bySubject[key].distribution.fail += 1;
      else if (m < 60) bySubject[key].distribution.pass += 1;
      else if (m < 75) bySubject[key].distribution.merit += 1;
      else bySubject[key].distribution.distinction += 1;
    }
    const subjectAverages = Object.values(bySubject).map(s => ({
      subject: s.subject,
      learnerCount: s.count,
      average: s.count ? +(s.total / s.count).toFixed(2) : 0,
      distribution: s.distribution,
    }));

    const atRiskMap = new Map();
    for (const r of records) {
      const m = parseFloat(r.mark);
      if (m < 50) {
        const key = r.Learner.id;
        if (!atRiskMap.has(key)) {
          atRiskMap.set(key, {
            learnerId: r.Learner.id,
            name: `${r.Learner.firstName} ${r.Learner.lastName}`,
            learnerCode: r.Learner.learnerCode,
            grade: r.Learner.grade,
            failedSubjects: [],
          });
        }
        atRiskMap.get(key).failedSubjects.push({ subject: r.Subject.name, mark: m, term: r.term });
      }
    }
    const atRisk = [...atRiskMap.values()];

    return res.json(ok({
      filters: { grade, term, academicYear },
      subjectAverages,
      atRisk,
      totalRecords: records.length,
    }, 'Academic report'));
  } catch (err) {
    return next(err);
  }
}

export async function paymentsReport(req, res, next) {
  try {
    const { dateFrom, dateTo } = req.query;
    const where = {};
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt[Op.gte] = new Date(dateFrom);
      if (dateTo) where.createdAt[Op.lte] = new Date(dateTo);
    }

    const all = await Payment.findAll({ where });
    const summary = {
      total: all.length,
      paidAmount: 0, pendingAmount: 0, failedAmount: 0,
      paidCount: 0, pendingCount: 0, failedCount: 0,
    };
    for (const p of all) {
      const amt = parseFloat(p.amount);
      if (p.status === 'PAID') { summary.paidAmount += amt; summary.paidCount++; }
      else if (p.status === 'PENDING') { summary.pendingAmount += amt; summary.pendingCount++; }
      else if (p.status === 'FAILED') { summary.failedAmount += amt; summary.failedCount++; }
    }

    const byType = {};
    for (const p of all) {
      byType[p.type] ??= { type: p.type, count: 0, total: 0 };
      byType[p.type].count += 1;
      if (p.status === 'PAID') byType[p.type].total += parseFloat(p.amount);
    }

    const monthly = await Payment.findAll({
      where: { status: 'PAID' },
      attributes: [
        [fn('DATE_FORMAT', col('paidAt'), '%Y-%m'), 'month'],
        [fn('SUM', col('amount')), 'total'],
        [fn('COUNT', col('id')), 'count'],
      ],
      group: [literal('month')],
      order: [literal('month ASC')],
      raw: true,
    });

    return res.json(ok({
      summary,
      byType: Object.values(byType),
      monthly,
    }, 'Payments report'));
  } catch (err) {
    return next(err);
  }
}

export async function enrolmentReport(_req, res, next) {
  try {
    const byGrade = await Learner.findAll({
      where: { status: 'ACTIVE' },
      attributes: ['grade', [fn('COUNT', col('id')), 'count']],
      group: ['grade'],
      order: [['grade', 'ASC']],
      raw: true,
    });

    const applicationStatus = await Application.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const totalActive = await Learner.count({ where: { status: 'ACTIVE' } });
    const totalParents = await User.count({ where: { role: 'parent', isActive: true } });
    const totalTeachers = await User.count({ where: { role: 'teacher', isActive: true } });

    const genderDist = await Learner.findAll({
      where: { status: 'ACTIVE' },
      attributes: ['gender', [fn('COUNT', col('id')), 'count']],
      group: ['gender'],
      raw: true,
    });

    return res.json(ok({
      summary: { totalActive, totalParents, totalTeachers },
      byGrade,
      applicationStatus,
      genderDist,
    }, 'Enrolment report'));
  } catch (err) {
    return next(err);
  }
}

export async function tripsReport(_req, res, next) {
  try {
    const trips = await Trip.findAll({
      include: [{
        model: TripLearner, as: 'assignments',
        include: [{ model: Payment, as: 'payment', attributes: ['status', 'amount'] }],
      }],
    });

    const data = trips.map(t => {
      const assignments = t.assignments || [];
      const consented = assignments.filter(a => a.consentSubmitted).length;
      const present = assignments.filter(a => a.attended === 'PRESENT').length;
      const absent = assignments.filter(a => a.attended === 'ABSENT').length;
      const paid = assignments.filter(a => a.payment?.status === 'PAID').length;
      return {
        id: t.id, name: t.name, venue: t.venue, tripDate: t.tripDate, cost: t.cost, status: t.status,
        assigned: assignments.length, consented, present, absent, paid,
      };
    });

    return res.json(ok(data, 'Trips report'));
  } catch (err) {
    return next(err);
  }
}

// ─── Excel export endpoints ─────────────────────────────────────────────

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F1B2D' } };
const HEADER_FONT = { color: { argb: 'FFFFFFFF' }, bold: true, size: 11 };
const ACCENT_FONT = { color: { argb: 'FFC8A96A' }, bold: true, size: 14 };

function styleHeaderRow(row) {
  row.eachCell(c => {
    c.fill = HEADER_FILL;
    c.font = HEADER_FONT;
    c.alignment = { vertical: 'middle', horizontal: 'left' };
    c.border = {
      top: { style: 'thin', color: { argb: 'FFE6E1D4' } },
      bottom: { style: 'thin', color: { argb: 'FFE6E1D4' } },
    };
  });
  row.height = 22;
}

async function sendWorkbook(res, wb, filename) {
  const buf = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.send(Buffer.from(buf));
}

export async function academicReportXlsx(req, res, next) {
  try {
    const { grade, term, academicYear = new Date().getFullYear() } = req.query;
    const where = { academicYear: parseInt(academicYear, 10) };
    if (term) where.term = term;
    const learnerWhere = grade ? { grade: parseInt(grade, 10) } : {};

    const records = await AcademicProgress.findAll({
      where,
      include: [
        { model: Subject, attributes: ['id', 'name', 'code'] },
        { model: Learner, attributes: ['id', 'firstName', 'lastName', 'grade', 'learnerCode'], where: learnerWhere },
      ],
    });

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Lesedi SMS';
    wb.created = new Date();

    const summarySheet = wb.addWorksheet('Subject averages');
    summarySheet.addRow(['Mahlasedi Senior Secondary School']).font = ACCENT_FONT;
    summarySheet.addRow([`Academic report — ${academicYear}${term ? ` Term ${term}` : ''}${grade ? ` Grade ${grade}` : ''}`]).font = { italic: true, color: { argb: 'FF6B6453' } };
    summarySheet.addRow([]);

    const headerRow = summarySheet.addRow(['Subject', 'Learners', 'Average %', 'Below 50%', '50–59%', '60–74%', '75%+']);
    styleHeaderRow(headerRow);

    const bySubject = {};
    for (const r of records) {
      const k = r.Subject.name;
      bySubject[k] ??= { subject: k, count: 0, total: 0, fail: 0, pass: 0, merit: 0, distinction: 0 };
      const m = parseFloat(r.mark);
      bySubject[k].count++;
      bySubject[k].total += m;
      if (m < 50) bySubject[k].fail++;
      else if (m < 60) bySubject[k].pass++;
      else if (m < 75) bySubject[k].merit++;
      else bySubject[k].distinction++;
    }
    Object.values(bySubject).sort((a, b) => a.subject.localeCompare(b.subject)).forEach(s => {
      summarySheet.addRow([
        s.subject, s.count,
        s.count ? +(s.total / s.count).toFixed(2) : 0,
        s.fail, s.pass, s.merit, s.distinction,
      ]);
    });
    summarySheet.columns = [
      { width: 38 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 12 }, { width: 12 },
    ];

    // At-risk sheet
    const atRiskSheet = wb.addWorksheet('At risk');
    atRiskSheet.addRow(['At-risk learners (any subject < 50%)']).font = ACCENT_FONT;
    atRiskSheet.addRow([]);
    const arHead = atRiskSheet.addRow(['Learner', 'Code', 'Grade', 'Subject', 'Mark %', 'Term']);
    styleHeaderRow(arHead);

    for (const r of records) {
      const m = parseFloat(r.mark);
      if (m < 50) {
        atRiskSheet.addRow([
          `${r.Learner.firstName} ${r.Learner.lastName}`,
          r.Learner.learnerCode,
          `Grade ${r.Learner.grade}`,
          r.Subject.name,
          +m.toFixed(2),
          `T${r.term}`,
        ]);
      }
    }
    atRiskSheet.columns = [
      { width: 28 }, { width: 16 }, { width: 10 }, { width: 28 }, { width: 12 }, { width: 8 },
    ];

    return sendWorkbook(res, wb, `academic-${academicYear}${term ? `-T${term}` : ''}${grade ? `-G${grade}` : ''}.xlsx`);
  } catch (err) {
    return next(err);
  }
}

export async function paymentsReportXlsx(req, res, next) {
  try {
    const { dateFrom, dateTo } = req.query;
    const where = {};
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt[Op.gte] = new Date(dateFrom);
      if (dateTo) where.createdAt[Op.lte] = new Date(dateTo);
    }
    const payments = await Payment.findAll({
      where,
      include: [
        { model: User, as: 'parent', attributes: ['firstName', 'lastName', 'email'] },
        { model: Learner, as: 'learner', attributes: ['firstName', 'lastName', 'learnerCode'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Payments');
    sheet.addRow(['Mahlasedi Senior Secondary School']).font = ACCENT_FONT;
    sheet.addRow(['Financial report' + (dateFrom || dateTo ? ` (${dateFrom || '…'} → ${dateTo || '…'})` : '')]).font = { italic: true, color: { argb: 'FF6B6453' } };
    sheet.addRow([]);

    const head = sheet.addRow([
      'Reference', 'Date', 'Parent', 'Learner', 'Type', 'Description',
      'Amount (ZAR)', 'Status', 'Paid at', 'Gateway',
    ]);
    styleHeaderRow(head);

    for (const p of payments) {
      sheet.addRow([
        p.reference,
        p.createdAt,
        p.parent ? `${p.parent.firstName} ${p.parent.lastName}` : '',
        p.learner ? `${p.learner.firstName} ${p.learner.lastName}` : '',
        p.type,
        p.description || '',
        Number(p.amount),
        p.status,
        p.paidAt || '',
        p.gatewayName,
      ]);
    }
    sheet.columns = [
      { width: 22 }, { width: 18 }, { width: 24 }, { width: 22 }, { width: 14 },
      { width: 30 }, { width: 14 }, { width: 12 }, { width: 18 }, { width: 16 },
    ];
    sheet.getColumn(7).numFmt = '#,##0.00';

    // Summary sheet
    const ss = wb.addWorksheet('Summary');
    ss.addRow(['Status', 'Count', 'Total (ZAR)']).eachCell(c => { c.font = HEADER_FONT; c.fill = HEADER_FILL; });
    const stats = { PAID: { c: 0, t: 0 }, PENDING: { c: 0, t: 0 }, FAILED: { c: 0, t: 0 }, REFUNDED: { c: 0, t: 0 } };
    for (const p of payments) {
      const s = stats[p.status] || (stats[p.status] = { c: 0, t: 0 });
      s.c++; s.t += Number(p.amount);
    }
    Object.entries(stats).forEach(([k, v]) => ss.addRow([k, v.c, +v.t.toFixed(2)]));
    ss.columns = [{ width: 14 }, { width: 10 }, { width: 16 }];
    ss.getColumn(3).numFmt = '#,##0.00';

    return sendWorkbook(res, wb, `payments-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (err) {
    return next(err);
  }
}

export async function enrolmentReportXlsx(_req, res, next) {
  try {
    const learners = await Learner.findAll({
      where: { status: 'ACTIVE' },
      include: [
        { model: Classroom, as: 'classroom', attributes: ['name', 'streamSignature'] },
        { model: User, as: 'parent', attributes: ['firstName', 'lastName', 'email', 'phone'] },
      ],
      order: [['grade', 'ASC'], ['lastName', 'ASC']],
    });

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Enrolment');
    sheet.addRow(['Mahlasedi Senior Secondary School']).font = ACCENT_FONT;
    sheet.addRow(['Active enrolment register']).font = { italic: true, color: { argb: 'FF6B6453' } };
    sheet.addRow([]);

    const head = sheet.addRow([
      'Code', 'Surname', 'First name', 'Gender', 'Grade', 'Class', 'Stream',
      'Maths option', 'Career stream', 'Parent', 'Parent phone', 'Parent email',
    ]);
    styleHeaderRow(head);

    for (const l of learners) {
      sheet.addRow([
        l.learnerCode,
        l.lastName,
        l.firstName,
        l.gender,
        `Grade ${l.grade}`,
        l.classroom?.name || '',
        l.classroom?.streamSignature || '',
        l.mathsOption || '',
        l.careerStream || '',
        l.parent ? `${l.parent.firstName} ${l.parent.lastName}` : '',
        l.parent?.phone || '',
        l.parent?.email || '',
      ]);
    }
    sheet.columns = [
      { width: 16 }, { width: 16 }, { width: 16 }, { width: 8 }, { width: 10 },
      { width: 10 }, { width: 30 }, { width: 18 }, { width: 22 }, { width: 26 },
      { width: 16 }, { width: 28 },
    ];

    return sendWorkbook(res, wb, `enrolment-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (err) {
    return next(err);
  }
}

export async function tripsReportXlsx(_req, res, next) {
  try {
    const trips = await Trip.findAll({
      include: [{
        model: TripLearner, as: 'assignments',
        include: [{ model: Payment, as: 'payment', attributes: ['status', 'amount'] }],
      }],
      order: [['tripDate', 'DESC']],
    });

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Trips');
    sheet.addRow(['Mahlasedi Senior Secondary School']).font = ACCENT_FONT;
    sheet.addRow(['School trips report']).font = { italic: true, color: { argb: 'FF6B6453' } };
    sheet.addRow([]);

    const head = sheet.addRow([
      'Trip', 'Venue', 'Date', 'Cost (ZAR)', 'Status',
      'Assigned', 'Consented', 'Paid', 'Present', 'Absent',
    ]);
    styleHeaderRow(head);

    for (const t of trips) {
      const a = t.assignments || [];
      sheet.addRow([
        t.name,
        t.venue || '',
        t.tripDate,
        Number(t.cost || 0),
        t.status,
        a.length,
        a.filter(x => x.consentSubmitted).length,
        a.filter(x => x.payment?.status === 'PAID').length,
        a.filter(x => x.attended === 'PRESENT').length,
        a.filter(x => x.attended === 'ABSENT').length,
      ]);
    }
    sheet.columns = [
      { width: 36 }, { width: 28 }, { width: 18 }, { width: 12 }, { width: 12 },
      { width: 10 }, { width: 12 }, { width: 8 }, { width: 10 }, { width: 10 },
    ];
    sheet.getColumn(4).numFmt = '#,##0.00';

    return sendWorkbook(res, wb, `trips-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (err) {
    return next(err);
  }
}
