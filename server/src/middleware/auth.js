import { verifyAccessToken } from '../utils/helpers.js';
import { fail } from '../utils/helpers.js';
import { User } from '../models/index.js';

/**
 * Strict auth: rejects any request without a valid Bearer token.
 * Use for endpoints that must know who the user is.
 */
export async function authenticateToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json(fail('Missing or malformed Authorization header', 'UNAUTHENTICATED'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (e) {
      const code = e.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      return res.status(401).json(fail('Token is invalid or expired', code));
    }

    // Hydrate fresh user (in case role changed / deactivated)
    const user = await User.findByPk(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json(fail('Account no longer active', 'ACCOUNT_INACTIVE'));
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      isPrincipal: !!user.isPrincipal,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Soft auth: if a valid Bearer token is present, attach the user to req.user.
 * If not — or if the token is invalid — proceed anonymously (req.user undefined).
 *
 * Used for endpoints like the public chatbot which is available to guests on
 * the landing page but should personalise replies when a user is signed in.
 */
export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next();

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(); // Bad token → continue as guest
    }

    const user = await User.findByPk(decoded.userId);
    if (user && user.isActive) {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        isPrincipal: !!user.isPrincipal,
      };
    }
    return next();
  } catch {
    return next(); // Defensive — never let optionalAuth block a request
  }
}

export function authorizeRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json(fail('Not authenticated', 'UNAUTHENTICATED'));
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json(fail('Forbidden: insufficient privileges', 'FORBIDDEN'));
    }
    return next();
  };
}

/**
 * Use after authorizeRole('admin') when the action requires the principal flag
 * (e.g. authorising overflow classrooms beyond approved capacity).
 */
export function requirePrincipal(req, res, next) {
  if (!req.user) return res.status(401).json(fail('Not authenticated', 'UNAUTHENTICATED'));
  if (!req.user.isPrincipal) {
    return res.status(403).json(fail('This action requires principal authorisation', 'PRINCIPAL_ONLY'));
  }
  return next();
}
