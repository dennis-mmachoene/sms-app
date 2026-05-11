import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { sequelize, testConnection } from './config/db.js';
import './models/index.js'; // ensures associations register

import authRoutes from './routes/auth.js';
import applicationRoutes from './routes/applications.js';
import learnerRoutes from './routes/learners.js';
import progressRoutes from './routes/progress.js';
import meetingRoutes from './routes/meetings.js';
import paymentRoutes from './routes/payments.js';
import tripRoutes from './routes/trips.js';
import userRoutes from './routes/users.js';
import reportRoutes from './routes/reports.js';
import notificationRoutes from './routes/notifications.js';
import chatbotRoutes from './routes/chatbot.js';
import referenceRoutes from './routes/reference.js';
import classroomRoutes from './routes/classrooms.js';

import { notFoundHandler, globalErrorHandler } from './middleware/errors.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ─── Security & infra middleware ─────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow uploads to be served
  contentSecurityPolicy: false, // we don't serve HTML from this API
}));

app.use(cors({
  origin: process.env.CLIENT_ORIGIN?.split(',').map(s => s.trim()) || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Static uploads (receipts, application docs)
const uploadsAbs = path.resolve(process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadsAbs));

// ─── Health check ────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'success',
    message: 'Lesedi API is up',
    data: {
      service: 'Lesedi SMS — Mahlasedi Senior Secondary School',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    },
  });
});

// ─── Routes ──────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/learners', learnerRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/reference', referenceRoutes);
app.use('/api/classrooms', classroomRoutes);
// ─── 404 & error handling ────────────────────────────────────────
app.use('/api/*', notFoundHandler);
app.use(globalErrorHandler);

// ─── Boot ────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 4000;

(async () => {
  try {
    await testConnection();

    if (process.env.AUTO_SYNC === 'true') {
      console.log('… Syncing models (AUTO_SYNC=true)');
      await sequelize.sync({ alter: true });
    }

    app.listen(PORT, () => {
      console.log('');
      console.log('╔══════════════════════════════════════════════════════╗');
      console.log('║                                                      ║');
      console.log('║  Lesedi SMS — Mahlasedi Senior Secondary School      ║');
      console.log(`║  API listening on http://localhost:${String(PORT).padEnd(18)}║`);
      console.log(`║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(39)}║`);
      console.log('║                                                      ║');
      console.log('╚══════════════════════════════════════════════════════╝');
      console.log('');
    });
  } catch (err) {
    console.error('✗ Failed to boot Lesedi server:', err);
    process.exit(1);
  }
})();

export default app;
