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
      .max(180)
      .email('Please enter a valid college email address.')
      .refine((v) => v.endsWith('@klu.ac.in'), {
        message: 'College email must end with @klu.ac.in.',
      }),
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
      .regex(/^\d{10,12}$/, 'Register number must be 10 to 12 digits only (no letters or symbols).'),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits only (no letters or symbols).'),
    academicDepartment: z.string().trim().min(2, 'Department/branch is required.').max(100),
    academicYear: z.enum(['1st Year', '2nd Year'], {
      message: 'Only 1st Year and 2nd Year students can apply.',
    }),
    collegeName: z
      .string()
      .trim()
      .max(180)
      .optional()
      .default('Kalasalingam Academy of Research and Education'),
  }),
  preferences: z.object({
    firstDepartment: z.string().trim().regex(objectIdRegex, 'Please select a valid first domain.'),
    secondDepartment: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || objectIdRegex.test(v), {
        message: 'Invalid second domain.',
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
    projectsAndAchievements: z.string().trim().max(2500).optional().default(''),
    githubUrl: z.string().trim().max(300).optional().default(''),
    linkedinUrl: z.string().trim().max(300).optional().default(''),
    portfolioUrl: optionalUrl,
  }),
  motivation: z.object({
    whyJoin: z
      .string()
      .trim()
      .min(20, 'Please share at least 20 characters on why you want to join and what you can contribute.')
      .max(3500),
    contribution: z.string().trim().max(2500).optional().default(''),
    expectations: z
      .string()
      .trim()
      .min(15, 'Please share at least 15 characters on what you expect to learn.')
      .max(2000),
    additionalInfo: z.string().trim().max(1500).optional().default(''),
  }),
});

export const trackLookupSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Please enter your college email or register number.')
    .max(180)
    .refine(
      (val) => {
        const lower = val.toLowerCase();
        const isKluEmail = /^[^\s@]+@klu\.ac\.in$/.test(lower);
        const isRegNo = /^\d{10,12}$/.test(val);
        return isKluEmail || isRegNo;
      },
      { message: 'Enter a valid @klu.ac.in email address or a 10–12 digit register number.' }
    ),
});
