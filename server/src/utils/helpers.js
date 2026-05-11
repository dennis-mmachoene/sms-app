import jwt from 'jsonwebtoken';

/** MHS-2026-0001 style learner codes. */
export function generateLearnerCode(year, sequence) {
  const seqStr = String(sequence).padStart(4, '0');
  return `MHS-${year}-${seqStr}`;
}

export function signAccessToken(payload) {
  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_TTL || '30m',
    algorithm: 'HS256',
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_TTL || '7d',
    algorithm: 'HS256',
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
}

/** Standard JSON envelope. */
export function ok(data, message = 'OK') {
  return { status: 'success', message, data };
}

export function fail(message, code = 'ERROR', extra = null) {
  return { status: 'error', message, code, data: extra };
}

export function paginate(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || 25;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function buildPaginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
