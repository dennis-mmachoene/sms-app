import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASSWORD
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
  });
  return transporter;
}

const SCHOOL_NAME = 'Mahlasedi Senior Secondary School';
const SYSTEM_NAME = 'Lesedi';
const PRIMARY = '#0F1B2D';
const ACCENT = '#C8A96A';
const PARCHMENT = '#FAF7F0';

function wrapHtml(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${title}</title></head>
<body style="margin:0;padding:0;background:${PARCHMENT};font-family:'Helvetica Neue',Arial,sans-serif;color:${PRIMARY};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PARCHMENT};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;border:1px solid #E6E1D4;overflow:hidden;">
        <tr>
          <td style="background:${PRIMARY};padding:28px 32px;color:#fff;">
            <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:0.5px;">Lesedi</div>
            <div style="color:${ACCENT};font-size:13px;letter-spacing:2px;text-transform:uppercase;margin-top:4px;">${SCHOOL_NAME}</div>
          </td>
        </tr>
        <tr><td style="padding:32px;font-size:15px;line-height:1.7;color:${PRIMARY};">${bodyHtml}</td></tr>
        <tr>
          <td style="background:#F4EFE3;padding:20px 32px;font-size:12px;color:#6B6453;border-top:1px solid #E6E1D4;">
            This is a system-generated message from ${SYSTEM_NAME} — ${SCHOOL_NAME}.<br/>
            Please do not reply to this email. For assistance, contact the school administration.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

async function send(to, subject, bodyHtml) {
  const html = wrapHtml(subject, bodyHtml);
  const fromName = process.env.SMTP_FROM_NAME || `${SYSTEM_NAME} — ${SCHOOL_NAME}`;
  const fromEmail = process.env.SMTP_FROM_EMAIL || 'no-reply@mahlasedi.school.za';

  try {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      console.log(`[email:dev] To=${to} | Subject=${subject}`);
      console.log(`[email:dev] Body preview: ${bodyHtml.replace(/<[^>]+>/g, '').slice(0, 160)}…`);
      return { mocked: true };
    }
    const info = await getTransporter().sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });
    return info;
  } catch (e) {
    console.error('[email] Failed to send:', e.message);
    return { error: e.message };
  }
}

// ─────────────────────────────────────────────────────────
//  Templates
// ─────────────────────────────────────────────────────────

export const emailService = {
  async accountVerification(to, name, link) {
    return send(to, 'Verify your Lesedi account', `
      <h2 style="font-family:Georgia,serif;color:${PRIMARY};margin:0 0 12px;">Welcome, ${name}.</h2>
      <p>Thank you for registering with Lesedi at ${SCHOOL_NAME}.</p>
      <p>Please verify your email address to activate your account:</p>
      <p style="margin:24px 0;"><a href="${link}" style="background:${PRIMARY};color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;display:inline-block;">Verify Email</a></p>
      <p style="color:#6B6453;font-size:13px;">This link expires in 24 hours.</p>`);
  },

  async applicationReceived(to, parentName, learnerName, applicationId) {
    return send(to, `Application received — ${learnerName}`, `
      <h2 style="font-family:Georgia,serif;margin:0 0 12px;">Application received</h2>
      <p>Dear ${parentName},</p>
      <p>We have received your enrolment application for <strong>${learnerName}</strong>.</p>
      <p>Reference: <code style="background:${PARCHMENT};padding:4px 8px;border-radius:4px;">APP-${applicationId}</code></p>
      <p>You will be notified by email once your application has been reviewed by the school administration.</p>`);
  },

  async applicationApproved(to, parentName, learnerName, learnerCode) {
    return send(to, `Application APPROVED — ${learnerName} is enrolled`, `
      <h2 style="font-family:Georgia,serif;color:${PRIMARY};margin:0 0 12px;">Application Approved</h2>
      <p>Dear ${parentName},</p>
      <p>We are pleased to inform you that <strong>${learnerName}</strong> has been accepted for enrolment at ${SCHOOL_NAME}.</p>
      <div style="background:${PARCHMENT};border-left:4px solid ${ACCENT};padding:18px;margin:18px 0;">
        <div style="text-transform:uppercase;letter-spacing:1.5px;font-size:11px;color:#6B6453;">Learner Code</div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:bold;letter-spacing:1px;">${learnerCode}</div>
      </div>
      <p>Please retain this code for all future correspondence. You may now log in to view your child's profile.</p>`);
  },

  async applicationRejected(to, parentName, learnerName, reason) {
    return send(to, `Application update — ${learnerName}`, `
      <h2 style="font-family:Georgia,serif;margin:0 0 12px;">Application Update</h2>
      <p>Dear ${parentName},</p>
      <p>After reviewing your application for <strong>${learnerName}</strong>, the school is unable to confirm enrolment at this time.</p>
      <div style="background:#FBEFEA;border-left:4px solid #B85C3C;padding:14px;margin:14px 0;">
        <div style="text-transform:uppercase;letter-spacing:1.5px;font-size:11px;color:#6B6453;">Reason</div>
        <div style="margin-top:6px;">${reason}</div>
      </div>
      <p>You are welcome to address the points above and resubmit a corrected application from your dashboard.</p>`);
  },

  async meetingApproved(to, parentName, teacherName, learnerName, confirmedDate) {
    return send(to, `Meeting confirmed with ${teacherName}`, `
      <h2 style="font-family:Georgia,serif;margin:0 0 12px;">Meeting Confirmed</h2>
      <p>Dear ${parentName},</p>
      <p>${teacherName} has confirmed your meeting regarding <strong>${learnerName}</strong>.</p>
      <p style="background:${PARCHMENT};padding:14px;border-radius:6px;"><strong>Date & time:</strong> ${new Date(confirmedDate).toLocaleString('en-ZA')}</p>`);
  },

  async meetingRejected(to, parentName, teacherName, learnerName, note) {
    return send(to, `Meeting request update — ${teacherName}`, `
      <p>Dear ${parentName},</p>
      <p>${teacherName} is unable to attend the meeting requested for <strong>${learnerName}</strong>.</p>
      ${note ? `<p style="background:${PARCHMENT};padding:14px;border-radius:6px;"><strong>Note:</strong> ${note}</p>` : ''}
      <p>Please propose a different time slot from your dashboard.</p>`);
  },

  async paymentReceipt(to, parentName, payment) {
    const amount = `R ${Number(payment.amount).toFixed(2)}`;
    return send(to, `Receipt — ${payment.reference}`, `
      <h2 style="font-family:Georgia,serif;margin:0 0 12px;">Payment Receipt</h2>
      <p>Dear ${parentName},</p>
      <p>We confirm receipt of the following payment:</p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;">
        <tr><td style="padding:8px 0;color:#6B6453;">Reference</td><td style="font-family:monospace;text-align:right;">${payment.reference}</td></tr>
        <tr><td style="padding:8px 0;color:#6B6453;">Type</td><td style="text-align:right;">${payment.type}</td></tr>
        <tr><td style="padding:8px 0;color:#6B6453;">Description</td><td style="text-align:right;">${payment.description || '—'}</td></tr>
        <tr><td style="padding:8px 0;color:#6B6453;border-top:1px solid #E6E1D4;"><strong>Amount</strong></td><td style="text-align:right;border-top:1px solid #E6E1D4;font-size:18px;font-weight:bold;">${amount}</td></tr>
      </table>
      <p>You can download a PDF receipt from your payments page in Lesedi.</p>`);
  },

  async tripCreated(to, parentName, tripName, tripDate) {
    return send(to, `New school trip — ${tripName}`, `
      <p>Dear ${parentName},</p>
      <p>A new school trip has been opened for your child:</p>
      <div style="background:${PARCHMENT};padding:14px;border-radius:6px;margin:14px 0;">
        <div style="font-size:18px;font-weight:bold;font-family:Georgia,serif;">${tripName}</div>
        <div style="color:#6B6453;margin-top:4px;">${new Date(tripDate).toLocaleDateString('en-ZA', { dateStyle: 'long' })}</div>
      </div>
      <p>Please log in to submit consent and payment if your child will participate.</p>`);
  },

  async marksUpdated(to, parentName, learnerName, subject, term, mark) {
    return send(to, `Progress updated — ${learnerName} (${subject})`, `
      <p>Dear ${parentName},</p>
      <p>A new mark has been recorded for <strong>${learnerName}</strong>:</p>
      <table style="width:100%;border-collapse:collapse;margin:14px 0;">
        <tr><td style="padding:6px 0;color:#6B6453;">Subject</td><td style="text-align:right;">${subject}</td></tr>
        <tr><td style="padding:6px 0;color:#6B6453;">Term</td><td style="text-align:right;">${term}</td></tr>
        <tr><td style="padding:6px 0;color:#6B6453;"><strong>Mark</strong></td><td style="text-align:right;font-size:18px;font-weight:bold;">${mark}%</td></tr>
      </table>
      <p>Log in to your dashboard to view full term-by-term progress.</p>`);
  },
};
