import mongoose from 'mongoose';
import { Application, APPLICATION_STATUSES } from '../models/Application.js';
import { ApplicationHistory } from '../models/ApplicationHistory.js';
import { Interview } from '../models/Interview.js';
import { Admin } from '../models/Admin.js';
import {
  updateStatusSchema,
  addNoteSchema,
  assignReviewerSchema,
  updateOnboardingSchema,
} from '../validators/adminValidator.js';
import { queueNotification } from '../services/notificationService.js';
import { buildCsv } from '../utils/csv.js';

const FINAL_DECISION_STATUSES = new Set(['SELECTED', 'WAITLISTED', 'NOT_SELECTED']);

const STATUS_NOTIFICATION_MAP = {
  SHORTLISTED: 'SHORTLISTED',
  SELECTED: 'SELECTED',
  WAITLISTED: 'WAITLISTED',
  NOT_SELECTED: 'NOT_SELECTED',
};

function buildApplicationFilter(query = {}) {
  const filter = {};
  if (query.status && APPLICATION_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }
  if (query.department && mongoose.Types.ObjectId.isValid(query.department)) {
    const deptId = new mongoose.Types.ObjectId(query.department);
    filter.$or = [
      { 'preferences.firstDepartment': deptId },
      { 'preferences.secondDepartment': deptId },
    ];
  }
  if (query.academicYear) {
    filter['personalInfo.academicYear'] = String(query.academicYear);
  }
  if (query.position && mongoose.Types.ObjectId.isValid(query.position)) {
    filter['preferences.preferredPosition'] = new mongoose.Types.ObjectId(query.position);
  }
  if (query.dateFrom || query.dateTo) {
    filter.createdAt = {};
    if (query.dateFrom) {
      const d = new Date(query.dateFrom);
      if (!Number.isNaN(d.getTime())) filter.createdAt.$gte = d;
    }
    if (query.dateTo) {
      const d = new Date(query.dateTo);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = d;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) delete filter.createdAt;
  }
  if (query.search && String(query.search).trim()) {
    const q = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    const searchClauses = [
      { applicationId: regex },
      { 'personalInfo.fullName': regex },
      { 'personalInfo.collegeEmail': regex },
      { 'personalInfo.registerNumber': regex },
      { 'preferences.firstDepartmentName': regex },
      { 'preferences.preferredPositionTitle': regex },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClauses }];
      delete filter.$or;
    } else {
      filter.$or = searchClauses;
    }
  }
  return filter;
}

export async function getDashboardStats(_req, res, next) {
  try {
    const [statusCounts, deptCounts, recentApps, upcomingInterviews] = await Promise.all([
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        {
          $group: {
            _id: '$preferences.firstDepartmentName',
            total: { $sum: 1 },
            shortlisted: {
              $sum: {
                $cond: [{ $in: ['$status', ['SHORTLISTED', 'INTERVIEW_SCHEDULED']] }, 1, 0],
              },
            },
            selected: { $sum: { $cond: [{ $eq: ['$status', 'SELECTED'] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Application.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('applicationId personalInfo.fullName preferences.firstDepartmentName status createdAt')
        .lean(),
      Interview.countDocuments({
        status: { $in: ['SCHEDULED', 'RESCHEDULED'] },
        scheduledAt: { $gte: new Date() },
      }),
    ]);

    const byStatus = {
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      SHORTLISTED: 0,
      INTERVIEW_SCHEDULED: 0,
      SELECTED: 0,
      WAITLISTED: 0,
      NOT_SELECTED: 0,
    };
    let total = 0;
    for (const row of statusCounts) {
      if (row._id in byStatus) byStatus[row._id] = row.count;
      total += row.count;
    }

    return res.json({
      success: true,
      data: {
        total,
        byStatus,
        upcomingInterviews,
        byDepartment: deptCounts.map((d) => ({
          department: d._id || 'Unassigned',
          total: d.total,
          shortlisted: d.shortlisted,
          selected: d.selected,
        })),
        recentApplications: recentApps.map((a) => ({
          applicationId: a.applicationId,
          fullName: a.personalInfo.fullName,
          department: a.preferences.firstDepartmentName,
          status: a.status,
          submittedAt: a.createdAt,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listApplications(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = buildApplicationFilter(req.query);
    const allowedSorts = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name: { 'personalInfo.fullName': 1 },
      status: { status: 1, createdAt: -1 },
    };
    const sort = allowedSorts[req.query.sort] || allowedSorts.newest;

    const [items, total] = await Promise.all([
      Application.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('assignedReviewer', 'name username role')
        .lean(),
      Application.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        items: items.map((a) => ({
          id: a._id.toString(),
          applicationId: a.applicationId,
          cycle: a.cycle,
          fullName: a.personalInfo.fullName,
          collegeEmail: a.personalInfo.collegeEmail,
          registerNumber: a.personalInfo.registerNumber,
          academicYear: a.personalInfo.academicYear,
          academicDepartment: a.personalInfo.academicDepartment,
          firstDepartmentName: a.preferences.firstDepartmentName,
          secondDepartmentName: a.preferences.secondDepartmentName,
          preferredPositionTitle: a.preferences.preferredPositionTitle,
          status: a.status,
          onboardingStatus: a.onboarding?.status || 'NOT_STARTED',
          assignedReviewer: a.assignedReviewer
            ? { id: a.assignedReviewer._id.toString(), name: a.assignedReviewer.name }
            : null,
          evaluatorName: a.evaluatorName || '',
          submittedAt: a.createdAt,
          updatedAt: a.updatedAt,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getApplicationDetail(req, res, next) {
  try {
    const ref = String(req.params.applicationId || '').toUpperCase().trim();
    const app = await Application.findOne({ applicationId: ref })
      .select('+internalNotes +decision.internalDecisionReason')
      .populate('assignedReviewer', 'name username role email')
      .lean();

    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const [history, interviews] = await Promise.all([
      ApplicationHistory.find({ application: app._id }).sort({ createdAt: -1 }).lean(),
      Interview.find({ application: app._id })
        .select('+privateNotes +feedback')
        .sort({ scheduledAt: -1 })
        .lean(),
    ]);

    return res.json({
      success: true,
      data: {
        id: app._id.toString(),
        applicationId: app.applicationId,
        cycle: app.cycle,
        status: app.status,
        personalInfo: app.personalInfo,
        preferences: app.preferences,
        skillsExperience: app.skillsExperience,
        motivation: app.motivation,
        decision: app.decision,
        onboarding: app.onboarding,
        assignedReviewer: app.assignedReviewer
          ? {
              id: app.assignedReviewer._id.toString(),
              name: app.assignedReviewer.name,
              username: app.assignedReviewer.username,
              role: app.assignedReviewer.role,
            }
          : null,
        evaluatorName: app.evaluatorName || '',
        internalNotes: app.internalNotes || [],
        history: history.map((h) => ({
          id: h._id.toString(),
          action: h.action,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          actorType: h.actorType,
          actorName: h.actorName,
          summary: h.summary,
          isPublic: h.isPublic,
          createdAt: h.createdAt,
        })),
        interviews: interviews.map((iv) => ({
          id: iv._id.toString(),
          scheduledAt: iv.scheduledAt,
          durationMinutes: iv.durationMinutes,
          mode: iv.mode,
          locationOrLink: iv.locationOrLink,
          interviewerName: iv.interviewerName,
          status: iv.status,
          candidateMessage: iv.candidateMessage,
          privateNotes: iv.privateNotes || '',
          feedback: iv.feedback || '',
          scores: iv.scores,
          history: iv.history || [],
          createdAt: iv.createdAt,
        })),
        submittedAt: app.createdAt,
        updatedAt: app.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateApplicationStatus(req, res, next) {
  try {
    const ref = String(req.params.applicationId || '').toUpperCase().trim();
    const parsed = updateStatusSchema.parse(req.body);

    // Final selection decisions require admin or superadmin role (explicit action)
    if (FINAL_DECISION_STATUSES.has(parsed.status) && req.admin.role === 'reviewer') {
      return res.status(403).json({
        success: false,
        message: 'Only admins and superadmins can record final selection, waitlist, or rejection decisions.',
      });
    }

    const existing = await Application.findOne({ applicationId: ref })
      .select('status personalInfo preferences decision')
      .lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const fromStatus = existing.status;
    const now = new Date();
    const updateFields = { status: parsed.status };

    if (FINAL_DECISION_STATUSES.has(parsed.status)) {
      updateFields.decision = {
        finalStatus: parsed.status,
        decidedAt: now,
        decidedBy: req.admin._id,
        publicMessage: parsed.publicMessage || '',
        internalDecisionReason: parsed.internalReason || '',
      };
    } else if (FINAL_DECISION_STATUSES.has(fromStatus) && !FINAL_DECISION_STATUSES.has(parsed.status)) {
      // Allow explicit reversal if moving back out of final decision
      updateFields['decision.finalStatus'] = null;
      updateFields['decision.decidedAt'] = now;
      updateFields['decision.decidedBy'] = req.admin._id;
      if (parsed.publicMessage !== undefined) {
        updateFields['decision.publicMessage'] = parsed.publicMessage || '';
      }
      if (parsed.internalReason !== undefined) {
        updateFields['decision.internalDecisionReason'] = parsed.internalReason || '';
      }
    } else if (parsed.publicMessage !== undefined && parsed.publicMessage !== '') {
      updateFields['decision.publicMessage'] = parsed.publicMessage;
    }

    const app = await Application.findOneAndUpdate(
      { _id: existing._id },
      { $set: updateFields },
      { new: true, runValidators: false }
    ).lean();

    const label = parsed.status.replace(/_/g, ' ');
    await ApplicationHistory.create({
      application: app._id,
      action: `STATUS_${parsed.status}`,
      fromStatus,
      toStatus: parsed.status,
      actorType: 'ADMIN',
      actor: req.admin._id,
      actorName: req.admin.name,
      summary: parsed.publicMessage
        ? `Status updated to ${label}: ${parsed.publicMessage}`
        : `Status updated from ${fromStatus.replace(/_/g, ' ')} to ${label}.`,
      isPublic: true,
      metadata: parsed.internalReason ? { hasInternalReason: true } : {},
    });

    if (parsed.notifyCandidate && STATUS_NOTIFICATION_MAP[parsed.status]) {
      const eventType = STATUS_NOTIFICATION_MAP[parsed.status];
      queueNotification({
        applicationId: app._id,
        recipientEmail: app.personalInfo.collegeEmail,
        eventType,
        dedupeKey: `${eventType}_${app.applicationId}_${now.getTime()}`,
        payload: {
          fullName: app.personalInfo.fullName,
          applicationId: app.applicationId,
          department: app.preferences.firstDepartmentName,
          publicMessage: parsed.publicMessage,
        },
      }).catch(() => {});
    }

    return res.json({
      success: true,
      message: `Application status updated to ${label}.`,
      data: {
        applicationId: app.applicationId,
        status: app.status,
        updatedAt: app.updatedAt,
        decision: {
          finalStatus: app.decision?.finalStatus || null,
          decidedAt: app.decision?.decidedAt || null,
          publicMessage: app.decision?.publicMessage || '',
        },
        onboarding: app.onboarding || { status: 'NOT_STARTED', remarks: '' },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function addInternalNote(req, res, next) {
  try {
    const ref = String(req.params.applicationId || '').toUpperCase().trim();
    const { note } = addNoteSchema.parse(req.body);

    const app = await Application.findOne({ applicationId: ref }).select('+internalNotes');
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    app.internalNotes.push({
      author: req.admin._id,
      authorName: req.admin.name,
      note,
    });
    await app.save();

    await ApplicationHistory.create({
      application: app._id,
      action: 'INTERNAL_NOTE_ADDED',
      fromStatus: app.status,
      toStatus: app.status,
      actorType: 'ADMIN',
      actor: req.admin._id,
      actorName: req.admin.name,
      summary: 'Added an internal review note.',
      isPublic: false,
    });

    return res.status(201).json({
      success: true,
      message: 'Internal note added.',
      data: app.internalNotes,
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignReviewer(req, res, next) {
  try {
    const ref = String(req.params.applicationId || '').toUpperCase().trim();
    const { reviewerId, evaluatorName } = assignReviewerSchema.parse(req.body);

    const update = {};
    let summary = 'Updated assignment.';
    let responseData = {};

    if (evaluatorName !== undefined) {
      update.evaluatorName = evaluatorName;
      summary = evaluatorName ? `Assigned evaluator: ${evaluatorName}` : 'Unassigned evaluator.';
      responseData.evaluatorName = evaluatorName;
    }

    if (reviewerId !== undefined) {
      let reviewer = null;
      if (reviewerId) {
        reviewer = await Admin.findById(reviewerId).lean();
        if (!reviewer || !reviewer.isActive) {
          return res.status(400).json({ success: false, message: 'Selected reviewer is invalid.' });
        }
      }
      update.assignedReviewer = reviewer ? reviewer._id : null;
      summary = reviewer ? `Assigned reviewer: ${reviewer.name}` : 'Unassigned reviewer.';
      responseData.assignedReviewer = reviewer
        ? { id: reviewer._id.toString(), name: reviewer.name }
        : null;
    }

    const app = await Application.findOneAndUpdate(
      { applicationId: ref },
      { $set: update },
      { new: true }
    );
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    await ApplicationHistory.create({
      application: app._id,
      action: 'REVIEWER_ASSIGNED',
      fromStatus: app.status,
      toStatus: app.status,
      actorType: 'ADMIN',
      actor: req.admin._id,
      actorName: req.admin.name,
      summary,
      isPublic: false,
    });

    return res.json({
      success: true,
      message: summary,
      data: responseData,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateOnboarding(req, res, next) {
  try {
    const ref = String(req.params.applicationId || '').toUpperCase().trim();
    const parsed = updateOnboardingSchema.parse(req.body);

    const app = await Application.findOne({ applicationId: ref });
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (app.status !== 'SELECTED') {
      return res.status(400).json({
        success: false,
        message: 'Onboarding can only be updated for SELECTED candidates.',
      });
    }

    app.onboarding = {
      status: parsed.status,
      remarks: parsed.remarks || '',
      completedAt: parsed.status === 'COMPLETED' ? new Date() : null,
    };
    await app.save();

    await ApplicationHistory.create({
      application: app._id,
      action: 'ONBOARDING_UPDATED',
      fromStatus: app.status,
      toStatus: app.status,
      actorType: 'ADMIN',
      actor: req.admin._id,
      actorName: req.admin.name,
      summary: `Onboarding marked ${parsed.status.replace(/_/g, ' ')}.`,
      isPublic: true,
    });

    return res.json({
      success: true,
      message: 'Onboarding status updated.',
      data: app.onboarding,
    });
  } catch (err) {
    return next(err);
  }
}

export async function exportApplicationsCsv(req, res, next) {
  try {
    const filter = buildApplicationFilter(req.query);
    const items = await Application.find(filter)
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean();

    const headers = [
      'Application ID',
      'Cycle',
      'Status',
      'Full Name',
      'College Email',
      'Register Number',
      'Phone',
      'Academic Department',
      'Academic Year',
      'First Dept Preference',
      'Second Dept Preference',
      'Preferred Position',
      'Technical Skills',
      'Creative Skills',
      'GitHub',
      'LinkedIn',
      'Portfolio',
      'Onboarding Status',
      'Submitted At',
    ];

    const rows = items.map((a) => [
      a.applicationId,
      a.cycle,
      a.status,
      a.personalInfo.fullName,
      a.personalInfo.collegeEmail,
      a.personalInfo.registerNumber,
      a.personalInfo.phone,
      a.personalInfo.academicDepartment,
      a.personalInfo.academicYear,
      a.preferences.firstDepartmentName,
      a.preferences.secondDepartmentName,
      a.preferences.preferredPositionTitle,
      (a.skillsExperience.technicalSkills || []).join('; '),
      (a.skillsExperience.creativeSkills || []).join('; '),
      a.skillsExperience.githubUrl,
      a.skillsExperience.linkedinUrl,
      a.skillsExperience.portfolioUrl,
      a.onboarding?.status || 'NOT_STARTED',
      a.createdAt ? new Date(a.createdAt).toISOString() : '',
    ]);

    const csv = buildCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="pixelit-applications-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
}
