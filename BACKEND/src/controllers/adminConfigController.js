import { RecruitmentConfig } from '../models/RecruitmentConfig.js';
import { Department } from '../models/Department.js';
import { Position } from '../models/Position.js';
import { FAQ } from '../models/FAQ.js';
import { Notification } from '../models/Notification.js';
import { retryNotificationById, retryFailedNotifications } from '../services/notificationService.js';
import {
  updateConfigSchema,
  departmentSchema,
  positionSchema,
  faqSchema,
} from '../validators/configValidator.js';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getAdminConfig(_req, res, next) {
  try {
    const config = await RecruitmentConfig.findOne({ key: 'GLOBAL' }).lean();
    return res.json({ success: true, data: config });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminConfig(req, res, next) {
  try {
    const parsed = updateConfigSchema.parse(req.body);
    let config = await RecruitmentConfig.findOne({ key: 'GLOBAL' });
    if (!config) {
      config = new RecruitmentConfig({ key: 'GLOBAL' });
    }

    if (parsed.cycle) config.cycle = parsed.cycle;
    if (parsed.status) config.status = parsed.status;
    if (parsed.openDate !== undefined) config.openDate = parsed.openDate ? new Date(parsed.openDate) : null;
    if (parsed.closeDate !== undefined) config.closeDate = parsed.closeDate ? new Date(parsed.closeDate) : null;
    if (parsed.hero) config.hero = { ...config.hero.toObject(), ...parsed.hero };
    if (parsed.about) config.about = { ...config.about.toObject(), ...parsed.about };
    if (parsed.processStages) config.processStages = parsed.processStages;
    if (parsed.benefits) config.benefits = parsed.benefits;
    if (parsed.contact) {
      const currentContact = config.contact.toObject();
      config.contact = {
        ...currentContact,
        ...parsed.contact,
        socialLinks: {
          ...currentContact.socialLinks,
          ...(parsed.contact.socialLinks || {}),
        },
      };
    }
    if (parsed.formConfig) {
      config.formConfig = { ...config.formConfig.toObject(), ...parsed.formConfig };
    }

    await config.save();
    return res.json({
      success: true,
      message: 'Recruitment configuration updated.',
      data: config,
    });
  } catch (err) {
    return next(err);
  }
}

// --- Departments ---
export async function listAdminDepartments(_req, res, next) {
  try {
    const [departments, positions] = await Promise.all([
      Department.find().sort({ order: 1, name: 1 }).lean(),
      Position.find().sort({ title: 1 }).lean(),
    ]);

    const byDept = new Map();
    for (const p of positions) {
      const k = p.department.toString();
      if (!byDept.has(k)) byDept.set(k, []);
      byDept.get(k).push({
        id: p._id.toString(),
        department: k,
        title: p.title,
        description: p.description,
        vacancies: p.vacancies,
        isActive: p.isActive,
      });
    }

    return res.json({
      success: true,
      data: departments.map((d) => ({
        id: d._id.toString(),
        name: d.name,
        slug: d.slug,
        tagline: d.tagline,
        description: d.description,
        icon: d.icon,
        skills: d.skills || [],
        responsibilities: d.responsibilities || [],
        eligibility: d.eligibility,
        isActive: d.isActive,
        acceptingApplications: d.acceptingApplications,
        order: d.order,
        positions: byDept.get(d._id.toString()) || [],
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const parsed = departmentSchema.parse(req.body);
    const slug = parsed.slug || slugify(parsed.name);
    const dept = await Department.create({ ...parsed, slug });
    return res.status(201).json({
      success: true,
      message: 'Department created.',
      data: { id: dept._id.toString(), ...dept.toObject(), _id: undefined },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateDepartment(req, res, next) {
  try {
    const parsed = departmentSchema.partial().parse(req.body);
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.json({
      success: true,
      message: 'Department updated.',
      data: { id: dept._id.toString(), ...dept.toObject(), _id: undefined },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDepartment(req, res, next) {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    await Position.deleteMany({ department: dept._id });
    return res.json({ success: true, message: 'Department removed.' });
  } catch (err) {
    return next(err);
  }
}

// --- Positions ---
export async function createPosition(req, res, next) {
  try {
    const parsed = positionSchema.parse(req.body);
    const deptExists = await Department.exists({ _id: parsed.department });
    if (!deptExists) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    const pos = await Position.create(parsed);
    return res.status(201).json({
      success: true,
      message: 'Position created.',
      data: {
        id: pos._id.toString(),
        department: pos.department.toString(),
        title: pos.title,
        description: pos.description,
        vacancies: pos.vacancies,
        isActive: pos.isActive,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updatePosition(req, res, next) {
  try {
    const parsed = positionSchema.partial().parse(req.body);
    const pos = await Position.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!pos) {
      return res.status(404).json({ success: false, message: 'Position not found.' });
    }
    return res.json({
      success: true,
      message: 'Position updated.',
      data: {
        id: pos._id.toString(),
        department: pos.department.toString(),
        title: pos.title,
        description: pos.description,
        vacancies: pos.vacancies,
        isActive: pos.isActive,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deletePosition(req, res, next) {
  try {
    const pos = await Position.findByIdAndDelete(req.params.id);
    if (!pos) {
      return res.status(404).json({ success: false, message: 'Position not found.' });
    }
    return res.json({ success: true, message: 'Position removed.' });
  } catch (err) {
    return next(err);
  }
}

// --- FAQs ---
export async function listAdminFaqs(_req, res, next) {
  try {
    const faqs = await FAQ.find().sort({ order: 1, createdAt: 1 }).lean();
    return res.json({
      success: true,
      data: faqs.map((f) => ({
        id: f._id.toString(),
        question: f.question,
        answer: f.answer,
        category: f.category,
        order: f.order,
        isActive: f.isActive,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createFaq(req, res, next) {
  try {
    const parsed = faqSchema.parse(req.body);
    const faq = await FAQ.create(parsed);
    return res.status(201).json({
      success: true,
      message: 'FAQ created.',
      data: { id: faq._id.toString(), ...faq.toObject(), _id: undefined },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateFaq(req, res, next) {
  try {
    const parsed = faqSchema.partial().parse(req.body);
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!faq) {
      return res.status(404).json({ success: false, message: 'FAQ not found.' });
    }
    return res.json({ success: true, message: 'FAQ updated.' });
  } catch (err) {
    return next(err);
  }
}

export async function deleteFaq(req, res, next) {
  try {
    const faq = await FAQ.findByIdAndDelete(req.params.id);
    if (!faq) {
      return res.status(404).json({ success: false, message: 'FAQ not found.' });
    }
    return res.json({ success: true, message: 'FAQ removed.' });
  } catch (err) {
    return next(err);
  }
}

// --- Notifications ---
export async function listNotifications(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = String(req.query.status);
    const items = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({
      success: true,
      data: items.map((n) => ({
        id: n._id.toString(),
        recipientEmail: n.recipientEmail,
        eventType: n.eventType,
        subject: n.subject,
        status: n.status,
        attempts: n.attempts,
        lastError: n.lastError,
        sentAt: n.sentAt,
        createdAt: n.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function retryNotification(req, res, next) {
  try {
    if (req.params.id === 'failed-batch') {
      const results = await retryFailedNotifications(20);
      return res.json({
        success: true,
        message: `Retried ${results.length} failed notification(s).`,
      });
    }
    const rec = await retryNotificationById(req.params.id);
    if (!rec) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({
      success: true,
      message: `Notification status: ${rec.status}`,
      data: { id: rec._id.toString(), status: rec.status, attempts: rec.attempts },
    });
  } catch (err) {
    return next(err);
  }
}
