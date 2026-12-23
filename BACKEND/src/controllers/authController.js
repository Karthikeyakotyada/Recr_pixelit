import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';
import { ADMIN_COOKIE_NAME } from '../middleware/authMiddleware.js';
import { signAdminToken } from '../services/tokenService.js';
import { loginSchema, createAdminSchema } from '../validators/adminValidator.js';
import { env } from '../config/env.js';

export async function loginAdmin(req, res, next) {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const identifier = username.toLowerCase();

    const admin = await Admin.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    }).select('+passwordHash');

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    const matches = await bcrypt.compare(password, admin.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin);

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: env.isProd ? 'none' : 'lax',
      maxAge: 12 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        admin: admin.toSafeJSON(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logoutAdmin(_req, res) {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.isProd ? 'none' : 'lax',
  });
  return res.json({ success: true, message: 'Signed out.' });
}

export async function getMe(req, res) {
  return res.json({
    success: true,
    data: req.admin.toSafeJSON(),
  });
}

export async function listAdmins(_req, res, next) {
  try {
    const admins = await Admin.find().sort({ role: 1, name: 1 });
    return res.json({
      success: true,
      data: admins.map((a) => a.toSafeJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createAdmin(req, res, next) {
  try {
    const parsed = createAdminSchema.parse(req.body);
    const exists = await Admin.findOne({
      $or: [{ username: parsed.username }, { email: parsed.email }],
    }).lean();
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An admin account with this username or email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const created = await Admin.create({
      name: parsed.name,
      username: parsed.username,
      email: parsed.email,
      passwordHash,
      role: parsed.role,
    });

    return res.status(201).json({
      success: true,
      message: 'Administrator account created.',
      data: created.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}
