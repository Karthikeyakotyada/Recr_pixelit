import { Router } from 'express';
import {
  submitApplication,
  trackWithToken,
  requestTrackingOtp,
  verifyTrackingOtp,
} from '../controllers/applicationController.js';
import {
  applicationSubmitLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
} from '../middleware/rateLimiters.js';

const router = Router();

router.post('/', applicationSubmitLimiter, submitApplication);
router.post('/track/token', otpVerifyLimiter, trackWithToken);
router.post('/track/request-otp', otpRequestLimiter, requestTrackingOtp);
router.post('/track/verify-otp', otpVerifyLimiter, verifyTrackingOtp);

export default router;
