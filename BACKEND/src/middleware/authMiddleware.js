import { Admin } from '../models/Admin.js';
import { verifyAdminToken } from '../services/tokenService.js';

export const ADMIN_COOKIE_NAME = 'pixelit_recr_admin';

export async function requireAdminAuth(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies && req.cookies[ADMIN_COOKIE_NAME]) {
      token = req.cookies[ADMIN_COOKIE_NAME];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const decoded = verifyAdminToken(token);
    const admin = await Admin.findById(decoded.sub);
    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Session is invalid or account is disabled.',
      });
    }

    req.admin = admin;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication session.',
    });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    return next();
  };
}
