import { Router } from 'express';
import { loginAdmin, logoutAdmin, getMe } from '../controllers/authController.js';
import { authLoginLimiter } from '../middleware/rateLimiters.js';
import { requireAdminAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', authLoginLimiter, loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/me', requireAdminAuth, getMe);

export default router;
