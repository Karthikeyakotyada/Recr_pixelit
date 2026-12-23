import { Router } from 'express';
import {
  submitApplication,
  trackApplication,
} from '../controllers/applicationController.js';
import {
  applicationSubmitLimiter,
  otpVerifyLimiter,
} from '../middleware/rateLimiters.js';

const router = Router();

router.post('/', applicationSubmitLimiter, submitApplication);
router.post('/track', otpVerifyLimiter, trackApplication);

export default router;
