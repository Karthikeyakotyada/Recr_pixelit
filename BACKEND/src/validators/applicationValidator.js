import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .optional()
  .default('')
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid http:// or https:// URL.' }
  );

const stringList = z
  .union([z.array(z.string().trim().min(1).max(60)), z.string().trim()])
  .optional()
  .default([])
  .transform((val) => {
    if (Array.isArray(val)) return val.slice(0, 25);
    if (!val) return [];
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 25);
  });

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const submitApplicationSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
  personalInfo: z.object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    collegeEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please enter a valid college email address.')
      .max(180),
    personalEmail: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .default('')
      .refine((v) => !v || z.string().email().safeParse(v).success, {
        message: 'Please enter a valid personal email address.',
      }),
    registerNumber: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{6,20}$/, 'Register number must be 6–20 letters/digits.'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s-]{10,16}$/, 'Enter a valid 10-digit phone number.')
      .transform((v) => v.replace(/[\s-]/g, '')),
    academicDepartment: z.string().trim().min(2, 'Department/branch is required.').max(100),
    academicYear: z.string().trim().min(2, 'Academic year is required.').max(30),
    collegeName: z
      .string()
      .trim()
      .max(180)
      .optional()
      .default('Kalasalingam Academy of Research and Education'),
  }),
  preferences: z.object({
    firstDepartment: z.string().trim().regex(objectIdRegex, 'Please select a valid first department.'),
    secondDepartment: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || objectIdRegex.test(v), {
        message: 'Invalid second department.',
      }),
    preferredPosition: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || objectIdRegex.test(v), {
        message: 'Invalid preferred position.',
      }),
    otherInterests: z.string().trim().max(600).optional().default(''),
  }),
  skillsExperience: z.object({
    technicalSkills: stringList,
    creativeSkills: stringList,
    previousExperience: z.string().trim().max(2000).optional().default(''),
    previousClubParticipation: z.string().trim().max(1500).optional().default(''),
    projectsAndAchievements: z.string().trim().max(2500).optional().default(''),
    githubUrl: optionalUrl,
    linkedinUrl: optionalUrl,
    portfolioUrl: optionalUrl,
  }),
  motivation: z.object({
    whyJoin: z
      .string()
      .trim()
      .min(20, 'Please share at least 20 characters explaining why you want to join.')
      .max(2500),
    contribution: z
      .string()
      .trim()
      .min(15, 'Please share at least 15 characters on what you can contribute.')
      .max(2500),
    expectations: z
      .string()
      .trim()
      .min(15, 'Please share at least 15 characters on what you expect to learn.')
      .max(2000),
    additionalInfo: z.string().trim().max(1500).optional().default(''),
  }),
});

export const trackByTokenSchema = z.object({
  applicationId: z.string().trim().toUpperCase().min(6).max(40),
  trackingToken: z.string().trim().min(12).max(200),
});

export const requestOtpSchema = z.object({
  applicationId: z.string().trim().toUpperCase().min(6).max(40),
  email: z.string().trim().toLowerCase().email('Enter the email used in your application.'),
});

export const verifyOtpSchema = z.object({
  applicationId: z.string().trim().toUpperCase().min(6).max(40),
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^[0-9]{6}$/, 'Verification code must be 6 digits.'),
});
