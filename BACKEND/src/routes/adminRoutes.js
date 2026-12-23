import { Router } from 'express';
import { requireAdminAuth, requireRole } from '../middleware/authMiddleware.js';
import { listAdmins, createAdmin } from '../controllers/authController.js';
import {
  getDashboardStats,
  listApplications,
  getApplicationDetail,
  updateApplicationStatus,
  addInternalNote,
  assignReviewer,
  updateOnboarding,
  exportApplicationsCsv,
} from '../controllers/adminApplicationController.js';
import {
  listInterviews,
  scheduleInterview,
  rescheduleInterview,
  cancelInterview,
  recordInterviewFeedback,
} from '../controllers/interviewController.js';
import {
  getAdminConfig,
  updateAdminConfig,
  listAdminDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createPosition,
  updatePosition,
  deletePosition,
  listAdminFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
  listNotifications,
  retryNotification,
} from '../controllers/adminConfigController.js';

const router = Router();

// All admin routes require authentication
router.use(requireAdminAuth);

// Dashboard overview
router.get('/stats', getDashboardStats);

// Applications
router.get('/applications', listApplications);
router.get('/applications/export', requireRole('superadmin', 'admin'), exportApplicationsCsv);
router.get('/applications/:applicationId', getApplicationDetail);
router.patch('/applications/:applicationId/status', updateApplicationStatus);
router.post('/applications/:applicationId/notes', addInternalNote);
router.patch('/applications/:applicationId/reviewer', requireRole('superadmin', 'admin'), assignReviewer);
router.patch('/applications/:applicationId/onboarding', requireRole('superadmin', 'admin'), updateOnboarding);

// Interviews
router.get('/interviews', listInterviews);
router.post('/interviews', requireRole('superadmin', 'admin'), scheduleInterview);
router.patch('/interviews/:id/reschedule', requireRole('superadmin', 'admin'), rescheduleInterview);
router.patch('/interviews/:id/cancel', requireRole('superadmin', 'admin'), cancelInterview);
router.patch('/interviews/:id/feedback', recordInterviewFeedback);

// Recruitment config (admin / superadmin only)
router.get('/config', getAdminConfig);
router.patch('/config', requireRole('superadmin', 'admin'), updateAdminConfig);

// Departments & positions
router.get('/departments', listAdminDepartments);
router.post('/departments', requireRole('superadmin', 'admin'), createDepartment);
router.patch('/departments/:id', requireRole('superadmin', 'admin'), updateDepartment);
router.delete('/departments/:id', requireRole('superadmin'), deleteDepartment);

router.post('/positions', requireRole('superadmin', 'admin'), createPosition);
router.patch('/positions/:id', requireRole('superadmin', 'admin'), updatePosition);
router.delete('/positions/:id', requireRole('superadmin', 'admin'), deletePosition);

// FAQs
router.get('/faqs', listAdminFaqs);
router.post('/faqs', requireRole('superadmin', 'admin'), createFaq);
router.patch('/faqs/:id', requireRole('superadmin', 'admin'), updateFaq);
router.delete('/faqs/:id', requireRole('superadmin', 'admin'), deleteFaq);

// Notifications
router.get('/notifications', requireRole('superadmin', 'admin'), listNotifications);
router.post('/notifications/:id/retry', requireRole('superadmin', 'admin'), retryNotification);

// Admin users management
router.get('/users', requireRole('superadmin', 'admin'), listAdmins);
router.post('/users', requireRole('superadmin'), createAdmin);

export default router;
