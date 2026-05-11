import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

const INK    = '#0F1B2D';
const GOLD   = '#C8A96A';
const MUTED  = '#6B6453';
const SOFT   = '#E6E1D4';
const PASS   = '#5A7D5A';
const FAIL   = '#A4453A';

/**
 * Convert a percentage to the South African NSC achievement rating.
 *
 * 7 → Outstanding (80–100), 6 → Meritorious (70–79), 5 → Substantial (60–69),
 * 4 → Adequate (50–59), 3 → Moderate (40–49), 2 → Elementary (30–39),
 * 1 → Not achieved (0–29).
 */
function nscRating(mark) {
  const m = Number(mark);
  if (Number.isNaN(m)) return { code: '—', label: 'No mark' };
  if (m >= 80) return { code: '7', label: 'Outstanding' };
  if (m >= 70) return { code: '6', label: 'Meritorious' };
  if (m >= 60) return { code: '5', label: 'Substantial' };
  if (m >= 50) return { code: '4', label: 'Adequate' };
  if (m >= 40) return { code: '3', label: 'Moderate' };
  if (m >= 30) return { code: '2', label: 'Elementary' };
  return { code: '1', label: 'Not achieved' };
}

/**
 * Generate a PDF report card and return the saved file path.
 */
export async function generateReportCardPdf({
  learner, marks, term, academicYear, classroom, classTeacher,
}) {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const fileName = `report-${learner.learnerCode}-T${term}-${academicYear}.pdf`;
  const filePath = path.join(UPLOAD_DIR, fileName);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 56 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      const PAGE_W = 595.28; // A4 in points
      const LEFT   = 56;
      const RIGHT  = 539;

      // ─── Header ───────────────────────────────────────────────
      doc.fillColor(INK).fontSize(22).font('Helvetica-Bold').text('Lesedi', LEFT, 56);
      doc.fontSize(10).fillColor(MUTED).font('Helvetica').text('Mahlasedi Senior Secondary School');
      doc.fontSize(9).text('P.O. Box 1342, Polokwane, Limpopo  •  admin@mahlasedi.school.za');

      // Right side — issued/term meta
      doc.fontSize(18).fillColor(INK).font('Helvetica-Bold')
        .text('REPORT CARD', LEFT, 56, { width: RIGHT - LEFT, align: 'right' });
      doc.fontSize(10).fillColor(MUTED).font('Helvetica')
        .text(`Term ${term}  ·  ${academicYear}`, LEFT, 78, { width: RIGHT - LEFT, align: 'right' });
      doc.text(`Issued ${new Date().toLocaleDateString('en-ZA', { dateStyle: 'long' })}`, LEFT, 92, { width: RIGHT - LEFT, align: 'right' });

      // Gold rule
      doc.moveTo(LEFT, 122).lineTo(RIGHT, 122).strokeColor(GOLD).lineWidth(1).stroke();

      // ─── Learner block ────────────────────────────────────────
      doc.y = 138;
      const learnerY = doc.y;

      doc.fontSize(9).fillColor(MUTED).font('Helvetica').text('LEARNER', LEFT, learnerY);
      doc.fontSize(14).fillColor(INK).font('Helvetica-Bold').text(`${learner.firstName} ${learner.lastName}`, LEFT, learnerY + 12);
      doc.fontSize(10).fillColor(MUTED).font('Courier').text(`${learner.learnerCode}  ·  ID ${learner.saIdNumber}`, LEFT, learnerY + 32);

      // Right column — class details
      const rightColX = 320;
      doc.fontSize(9).fillColor(MUTED).font('Helvetica').text('CLASS', rightColX, learnerY);
      doc.fontSize(14).fillColor(INK).font('Helvetica-Bold').text(`Grade ${learner.grade}  ·  ${classroom?.name || '—'}`, rightColX, learnerY + 12);
      if (classTeacher) {
        doc.fontSize(10).fillColor(MUTED).font('Helvetica').text(`Class teacher: ${classTeacher.firstName} ${classTeacher.lastName}`, rightColX, learnerY + 32);
      }

      doc.y = learnerY + 60;

      // ─── Marks table ──────────────────────────────────────────
      doc.moveDown(0.5);
      const tableTop = doc.y + 6;

      // Column geometry
      const colSubject = LEFT;
      const colMark    = 360;
      const colCode    = 410;
      const colRating  = 450;

      // Header row
      doc.rect(LEFT, tableTop, RIGHT - LEFT, 22).fillColor(INK).fill();
      doc.fillColor('#FAF7F0').fontSize(9).font('Helvetica-Bold');
      doc.text('SUBJECT',     colSubject + 8, tableTop + 7);
      doc.text('MARK %',      colMark,        tableTop + 7, { width: 40, align: 'right' });
      doc.text('CODE',        colCode,        tableTop + 7, { width: 30, align: 'center' });
      doc.text('ACHIEVEMENT', colRating,      tableTop + 7, { width: RIGHT - colRating - 8, align: 'left' });

      // Body rows
      let rowY = tableTop + 22;
      let total = 0;
      let count = 0;

      marks.forEach((m, idx) => {
        const subjectName = m.Subject?.name || 'Subject';
        const markVal = Number(m.mark);
        const r = nscRating(markVal);
        const rowH = 22;
        const stripeColor = idx % 2 === 0 ? '#FAF7F0' : '#FFFFFF';

        doc.rect(LEFT, rowY, RIGHT - LEFT, rowH).fillColor(stripeColor).fill();
        doc.fillColor(INK).font('Helvetica').fontSize(10).text(subjectName, colSubject + 8, rowY + 6, { width: colMark - colSubject - 12 });
        doc.fillColor(markVal >= 50 ? PASS : FAIL).font('Helvetica-Bold')
          .text(`${markVal.toFixed(0)}`, colMark, rowY + 6, { width: 40, align: 'right' });
        doc.fillColor(INK).font('Helvetica-Bold').fontSize(11)
          .text(r.code, colCode, rowY + 5, { width: 30, align: 'center' });
        doc.fillColor(MUTED).font('Helvetica').fontSize(10)
          .text(r.label, colRating, rowY + 6, { width: RIGHT - colRating - 8 });

        rowY += rowH;
        total += markVal;
        count += 1;
      });

      // Bottom border
      doc.moveTo(LEFT, rowY).lineTo(RIGHT, rowY).strokeColor(SOFT).lineWidth(0.5).stroke();

      // ─── Summary ──────────────────────────────────────────────
      const avg = count ? total / count : 0;
      const summaryY = rowY + 18;

      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('OVERALL AVERAGE', LEFT, summaryY);
      doc.fillColor(avg >= 50 ? PASS : FAIL).fontSize(28).font('Helvetica-Bold')
        .text(`${avg.toFixed(1)}%`, LEFT, summaryY + 12);

      const ratingForAvg = nscRating(avg);
      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('NSC ACHIEVEMENT', 200, summaryY);
      doc.fillColor(INK).fontSize(28).font('Helvetica-Bold')
        .text(ratingForAvg.code, 200, summaryY + 12);
      doc.fillColor(MUTED).fontSize(10).font('Helvetica')
        .text(ratingForAvg.label, 200, summaryY + 46);

      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('SUBJECTS', 350, summaryY);
      doc.fillColor(INK).fontSize(28).font('Helvetica-Bold')
        .text(String(count), 350, summaryY + 12);

      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('STATUS', 460, summaryY);
      const statusColor = avg >= 50 ? PASS : FAIL;
      doc.fillColor(statusColor).fontSize(14).font('Helvetica-Bold')
        .text(avg >= 50 ? 'PROMOTED PROVISIONALLY' : 'NEEDS SUPPORT', 460, summaryY + 14, { width: RIGHT - 460 });

      // ─── Class teacher signature block ────────────────────────
      const sigY = summaryY + 90;
      doc.moveTo(LEFT, sigY).lineTo(RIGHT, sigY).strokeColor(SOFT).lineWidth(0.5).stroke();

      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('CLASS TEACHER', LEFT, sigY + 12);
      if (classTeacher) {
        doc.fillColor(INK).fontSize(11).font('Helvetica-Bold').text(`${classTeacher.firstName} ${classTeacher.lastName}`, LEFT, sigY + 24);
      }
      doc.moveTo(LEFT, sigY + 60).lineTo(LEFT + 200, sigY + 60).strokeColor(INK).lineWidth(0.4).stroke();
      doc.fillColor(MUTED).fontSize(8).font('Helvetica').text('Signature', LEFT, sigY + 64);

      // Right — principal
      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('PRINCIPAL', 350, sigY + 12);
      doc.fillColor(INK).fontSize(11).font('Helvetica-Bold').text('David Manganye', 350, sigY + 24);
      doc.moveTo(350, sigY + 60).lineTo(550, sigY + 60).strokeColor(INK).lineWidth(0.4).stroke();
      doc.fillColor(MUTED).fontSize(8).font('Helvetica').text('Signature', 350, sigY + 64);

      // ─── Achievement key (footer area) ───────────────────────
      const keyY = sigY + 100;
      doc.fillColor(MUTED).fontSize(8).font('Helvetica-Bold').text('NSC ACHIEVEMENT LEVELS', LEFT, keyY);
      const levels = [
        '7 — Outstanding (80–100)',
        '6 — Meritorious (70–79)',
        '5 — Substantial (60–69)',
        '4 — Adequate (50–59)',
        '3 — Moderate (40–49)',
        '2 — Elementary (30–39)',
        '1 — Not achieved (0–29)',
      ];
      doc.fillColor(MUTED).fontSize(8).font('Helvetica');
      levels.forEach((l, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        doc.text(l, LEFT + col * 120, keyY + 14 + row * 12);
      });

      // Footer note
      doc.fontSize(7).fillColor(MUTED).font('Helvetica').text(
        'This report is electronically generated by the Lesedi School Management System and is the official Term ' + term + ' record for the listed learner. Retain for your records.',
        LEFT, 790, { width: RIGHT - LEFT, align: 'center' }
      );

      doc.end();
      stream.on('finish', () => resolve(filePath));
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}
