import { isDbConnected } from '../config/db.js';
import { RecruitmentConfig } from '../models/RecruitmentConfig.js';
import { Department } from '../models/Department.js';
import { Position } from '../models/Position.js';
import { FAQ } from '../models/FAQ.js';
import { Application } from '../models/Application.js';
import { env } from '../config/env.js';

export function computeEffectiveStatus(config) {
  if (!config) return 'CLOSED';
  if (config.status === 'CLOSED') return 'CLOSED';
  const now = Date.now();
  if (config.openDate && new Date(config.openDate).getTime() > now) return 'CLOSED';
  if (config.closeDate && new Date(config.closeDate).getTime() < now) return 'CLOSED';
  return config.status;
}

export async function getHealth(_req, res) {
  const dbReady = isDbConnected();
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    service: 'pixelit-recruitments-api',
    database: dbReady ? 'connected' : 'unavailable',
    emailConfigured: env.isSmtpConfigured,
    timestamp: new Date().toISOString(),
  });
}

export async function getPublicConfig(_req, res, next) {
  try {
    let config = await RecruitmentConfig.findOne({ key: 'GLOBAL' }).lean();
    if (!config) {
      return res.status(503).json({
        success: false,
        message: 'Recruitment configuration has not been initialized yet.',
      });
    }

    const effectiveStatus = computeEffectiveStatus(config);

    // Public-safe projection without internal MongoDB _id
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return res.json({
      success: true,
      data: {
        cycle: config.cycle,
        status: effectiveStatus,
        rawStatus: config.status,
        openDate: config.openDate,
        closeDate: config.closeDate,
        hero: config.hero,
        about: config.about,
        processStages: config.processStages || [],
        benefits: config.benefits || [],
        contact: config.contact,
        formConfig: config.formConfig,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicDepartments(req, res, next) {
  try {
    const acceptingOnly = req.query.accepting === 'true';
    const filter = { isActive: true };
    if (acceptingOnly) {
      filter.acceptingApplications = true;
    }

    const [departments, positions] = await Promise.all([
      Department.find(filter).sort({ order: 1, name: 1 }).lean(),
      Position.find({ isActive: true }).sort({ title: 1 }).lean(),
    ]);

    const posByDept = new Map();
    for (const p of positions) {
      const key = p.department.toString();
      if (!posByDept.has(key)) posByDept.set(key, []);
      posByDept.get(key).push({
        id: p._id.toString(),
        title: p.title,
        description: p.description,
        vacancies: p.vacancies,
      });
    }

    const data = departments.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      slug: d.slug,
      tagline: d.tagline,
      description: d.description,
      icon: d.icon,
      skills: d.skills || [],
      responsibilities: d.responsibilities || [],
      eligibility: d.eligibility,
      acceptingApplications: d.acceptingApplications,
      order: d.order,
      positions: posByDept.get(d._id.toString()) || [],
    }));

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicFaqs(_req, res, next) {
  try {
    const faqs = await FAQ.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    return res.json({
      success: true,
      data: faqs.map((f) => ({
        id: f._id.toString(),
        question: f.question,
        answer: f.answer,
        category: f.category,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicApplicantsStatus(_req, res, next) {
  try {
    const apps = await Application.find({
      status: { $ne: 'NOT_SELECTED' },
    })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(200)
      .select('personalInfo.fullName preferences.firstDepartmentName status updatedAt')
      .lean();

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      data: apps.map((a) => ({
        id: a._id.toString(),
        fullName: a.personalInfo?.fullName || 'Applicant',
        domain: a.preferences?.firstDepartmentName || '',
        status: a.status,
        updatedAt: a.updatedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}
