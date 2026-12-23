import { Router } from 'express';
import {
  getHealth,
  getPublicConfig,
  getPublicDepartments,
  getPublicFaqs,
} from '../controllers/publicController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/config', getPublicConfig);
router.get('/departments', getPublicDepartments);
router.get('/faqs', getPublicFaqs);

export default router;
