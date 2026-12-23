import { z } from 'zod';
import { APPLICATION_STATUSES } from '../models/Application.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const loginSchema = z.object({
  username: z.string().trim().min(2, 'Username or email is required.').max(180),
  password: z.string().min(1, 'Password is required.').max(200),
});

export const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,50}$/, 'Invalid username format.'),
  email: z.string().trim().toLowerCase().email().max(180),
  password: z.string().min(10, 'Password must be at least 10 characters.').max(200),
  role: z.enum(['superadmin', 'admin', 'reviewer']).default('reviewer'),
});

export const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  publicMessage: z.string().trim().max(1000).optional().default(''),
  internalReason: z.string().trim().max(1000).optional().default(''),
  notifyCandidate: z.boolean().optional().default(true),
});

export const addNoteSchema = z.object({
  note: z.string().trim().min(2, 'Note cannot be empty.').max(2000),
});

export const EVALUATOR_NAMES = ['Guru Gokul', 'Sai Teja', 'Logesh', 'Karthikeya'];

export const assignReviewerSchema = z.object({
  reviewerId: z.string().trim().regex(objectIdRegex, 'Invalid reviewer ID.').nullable().optional(),
  evaluatorName: z
    .string()
    .trim()
    .refine((v) => v === '' || EVALUATOR_NAMES.includes(v), {
      message: 'Please select a valid evaluator.',
    })
    .optional(),
});

export const updateOnboardingSchema = z.object({
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
  remarks: z.string().trim().max(1000).optional().default(''),
});

export const scheduleInterviewSchema = z.object({
  applicationId: z.string().trim().min(6).max(40),
  scheduledAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  durationMinutes: z.coerce.number().int().min(10).max(180).default(30),
  mode: z.enum(['ONLINE', 'IN_PERSON']).default('ONLINE'),
  locationOrLink: z.string().trim().min(3, 'Meeting link or room location is required.').max(500),
  interviewerId: z.string().trim().regex(objectIdRegex).optional().nullable(),
  interviewerName: z.string().trim().min(2, 'Interviewer name is required.').max(120),
  candidateMessage: z.string().trim().max(1000).optional().default(''),
  privateNotes: z.string().trim().max(3000).optional().default(''),
});

export const rescheduleInterviewSchema = z.object({
  scheduledAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  durationMinutes: z.coerce.number().int().min(10).max(180).optional(),
  mode: z.enum(['ONLINE', 'IN_PERSON']).optional(),
  locationOrLink: z.string().trim().min(3).max(500).optional(),
  interviewerName: z.string().trim().min(2).max(120).optional(),
  candidateMessage: z.string().trim().max(1000).optional().default(''),
  note: z.string().trim().max(500).optional().default(''),
});

export const cancelInterviewSchema = z.object({
  candidateMessage: z.string().trim().max(1000).optional().default(''),
  note: z.string().trim().max(500).optional().default(''),
});

const scoreField = z.coerce.number().min(0).max(10).nullable().optional();

export const interviewFeedbackSchema = z.object({
  status: z.enum(['COMPLETED', 'NO_SHOW', 'SCHEDULED', 'RESCHEDULED']).optional(),
  feedback: z.string().trim().max(3000).optional().default(''),
  privateNotes: z.string().trim().max(3000).optional().default(''),
  scores: z
    .object({
      technical: scoreField,
      communication: scoreField,
      problemSolving: scoreField,
      cultureFit: scoreField,
      overall: scoreField,
    })
    .optional(),
});
