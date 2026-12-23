import { Router } from 'express';
import {
  getHealth,
  getPublicConfig,
  getPublicDepartments,
  getPublicFaqs,
  getPublicApplicantsStatus,
} from '../controllers/publicController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/config', getPublicConfig);
router.get('/departments', getPublicDepartments);
router.get('/faqs', getPublicFaqs);
router.get('/applicants/status', getPublicApplicantsStatus);

export default router;
