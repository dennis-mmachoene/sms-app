import { validationResult } from 'express-validator';
import { fail } from '../utils/helpers.js';

export function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const formatted = errors.array().map((e) => ({
    field: e.path,
    message: e.msg,
    value: e.value,
  }));
  return res.status(400).json(fail('Validation failed', 'VALIDATION_ERROR', formatted));
}

export function notFoundHandler(_req, res) {
  return res.status(404).json(fail('Resource not found', 'NOT_FOUND'));
}

export function globalErrorHandler(err, _req, res, _next) {
  console.error('[error]', err);
  const status = err.status || err.statusCode || 500;
  return res.status(status).json(
    fail(
      process.env.NODE_ENV === 'production' && status === 500
        ? 'Internal server error'
        : err.message || 'Unexpected error',
      err.code || 'SERVER_ERROR'
    )
  );
}
