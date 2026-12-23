import { z } from 'zod';

const stringArray = z.array(z.string().trim().min(1).max(200)).max(30);

export const updateConfigSchema = z.object({
  cycle: z.string().trim().toUpperCase().min(2).max(30).optional(),
  status: z.enum(['OPEN', 'CLOSING_SOON', 'CLOSED']).optional(),
  openDate: z.string().nullable().optional(),
  closeDate: z.string().nullable().optional(),
  hero: z
    .object({
      badge: z.string().trim().max(120).optional(),
      headlineTop: z.string().trim().max(120).optional(),
      headlineAccent: z.string().trim().max(120).optional(),
      subtitle: z.string().trim().max(400).optional(),
      primaryCtaText: z.string().trim().max(60).optional(),
      secondaryCtaText: z.string().trim().max(60).optional(),
    })
    .optional(),
  about: z
    .object({
      title: z.string().trim().max(120).optional(),
      subtitle: z.string().trim().max(300).optional(),
      mission: z.string().trim().max(800).optional(),
      vision: z.string().trim().max(800).optional(),
      description: z.string().trim().max(1500).optional(),
      highlights: stringArray.optional(),
    })
    .optional(),
  processStages: z
    .array(
      z.object({
        stepNumber: z.coerce.number().int().min(1).max(20),
        title: z.string().trim().min(2).max(80),
        description: z.string().trim().min(2).max(400),
        timeline: z.string().trim().max(60).optional().default(''),
      })
    )
    .max(12)
    .optional(),
  benefits: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(80),
        description: z.string().trim().min(2).max(400),
        icon: z.string().trim().max(40).optional().default('Sparkles'),
      })
    )
    .max(12)
    .optional(),
  contact: z
    .object({
      email: z.string().trim().email().max(180).optional(),
      phone: z.string().trim().max(40).optional(),
      institution: z.string().trim().max(240).optional(),
      socialLinks: z
        .object({
          instagram: z.string().trim().max(300).optional(),
          linkedin: z.string().trim().max(300).optional(),
          github: z.string().trim().max(300).optional(),
          website: z.string().trim().max(300).optional(),
        })
        .optional(),
    })
    .optional(),
  formConfig: z
    .object({
      allowSecondDepartment: z.boolean().optional(),
      requireCollegeEmail: z.boolean().optional(),
      requirePortfolioOrLinks: z.boolean().optional(),
      academicYears: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
      collegeDefault: z.string().trim().max(180).optional(),
    })
    .optional(),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens.')
    .max(100)
    .optional(),
  tagline: z.string().trim().max(160).optional().default(''),
  description: z.string().trim().min(10).max(1500),
  icon: z.string().trim().max(40).optional().default('Code2'),
  skills: stringArray.optional().default([]),
  responsibilities: stringArray.optional().default([]),
  eligibility: z.string().trim().max(600).optional().default(''),
  isActive: z.boolean().optional().default(true),
  acceptingApplications: z.boolean().optional().default(true),
  order: z.coerce.number().int().min(0).max(100).optional().default(0),
});

export const positionSchema = z.object({
  department: z.string().trim().regex(/^[a-fA-F0-9]{24}$/, 'Valid department ID is required.'),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional().default(''),
  vacancies: z.coerce.number().int().min(0).max(500).default(5),
  isActive: z.boolean().optional().default(true),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2000),
  category: z.string().trim().max(60).optional().default('General'),
  order: z.coerce.number().int().min(0).max(200).optional().default(0),
  isActive: z.boolean().optional().default(true),
});
