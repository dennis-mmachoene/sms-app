import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { User, RefreshToken } from '../models/index.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  ok,
  fail,
} from '../utils/helpers.js';
import { emailService } from '../services/emailService.js';

const REFRESH_COOKIE_NAME = 'lesedi_refresh';
const REFRESH_TTL_DAYS = 7;
const BCRYPT_COST = 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
}

export async function register(req, res, next) {
  try {
    const { email, password, firstName, lastName, phone } = req.body;
    const existing = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json(fail('Email is already registered', 'EMAIL_EXISTS'));

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      phone: phone || null,
      role: 'parent',
      isActive: true,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
    });

    const verifyLink = `${process.env.CLIENT_ORIGIN}/verify-email?token=${verificationToken}`;
    emailService.accountVerification(user.email, user.firstName, verifyLink).catch(() => {});

    return res.status(201).json(
      ok(
        { userId: user.id, email: user.email, role: user.role },
        'Account created. Please check your email to verify.'
      )
    );
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user) return res.status(401).json(fail('Invalid email or password', 'INVALID_CREDENTIALS'));
    if (!user.isActive) return res.status(403).json(fail('Account has been deactivated', 'ACCOUNT_INACTIVE'));

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json(fail('Invalid email or password', 'INVALID_CREDENTIALS'));

    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = signAccessToken({ userId: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken({ userId: user.id });

    await RefreshToken.create({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      userAgent: req.headers['user-agent'] || null,
      ipAddress: req.ip,
      expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
    });

    setRefreshCookie(res, refreshToken);
    return res.json(
      ok({
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      }, 'Logged in')
    );
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) return res.status(401).json(fail('No refresh token', 'NO_REFRESH_TOKEN'));

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch (e) {
      clearRefreshCookie(res);
      return res.status(401).json(fail('Invalid refresh token', 'INVALID_REFRESH'));
    }

    const stored = await RefreshToken.findOne({
      where: { userId: decoded.userId, tokenHash: hashToken(token), revokedAt: null },
    });
    if (!stored) {
      clearRefreshCookie(res);
      return res.status(401).json(fail('Refresh token revoked', 'REFRESH_REVOKED'));
    }
    if (stored.expiresAt < new Date()) {
      clearRefreshCookie(res);
      return res.status(401).json(fail('Refresh token expired', 'REFRESH_EXPIRED'));
    }

    const user = await User.findByPk(decoded.userId);
    if (!user || !user.isActive) {
      clearRefreshCookie(res);
      return res.status(401).json(fail('User no longer active', 'ACCOUNT_INACTIVE'));
    }

    const accessToken = signAccessToken({ userId: user.id, role: user.role, email: user.email });
    return res.json(ok({ accessToken }, 'Token refreshed'));
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      await RefreshToken.update(
        { revokedAt: new Date() },
        { where: { tokenHash: hashToken(token) } }
      );
    }
    clearRefreshCookie(res);
    return res.json(ok(null, 'Logged out'));
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'email', 'role', 'firstName', 'lastName', 'phone', 'isEmailVerified', 'createdAt'],
    });
    return res.json(ok(user, 'Current user'));
  } catch (err) {
    return next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { token } = req.body;
    const user = await User.findOne({ where: { emailVerificationToken: token } });
    if (!user) return res.status(400).json(fail('Invalid verification token', 'INVALID_TOKEN'));

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    await user.save();
    return res.json(ok(null, 'Email verified'));
  } catch (err) {
    return next(err);
  }
}
