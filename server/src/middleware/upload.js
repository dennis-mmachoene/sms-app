import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fail } from '../utils/helpers.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const MAX_BYTES = parseInt(process.env.MAX_UPLOAD_BYTES, 10) || 5 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const random = crypto.randomBytes(16).toString('hex');
    cb(null, `${Date.now()}-${random}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    return cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: PDF, PNG, JPG.`), false);
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_BYTES, files: 5 },
});

export function multerErrorHandler(err, _req, res, next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json(fail(err.message, 'UPLOAD_ERROR'));
  }
  if (err && err.message?.startsWith('Unsupported file type')) {
    return res.status(400).json(fail(err.message, 'UPLOAD_ERROR'));
  }
  return next(err);
}
