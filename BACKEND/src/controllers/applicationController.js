import { Application } from '../models/Application.js';
import { ApplicationHistory } from '../models/ApplicationHistory.js';
import { Department } from '../models/Department.js';
import { Position } from '../models/Position.js';
import { RecruitmentConfig } from '../models/RecruitmentConfig.js';
import { Interview } from '../models/Interview.js';
import {
  submitApplicationSchema,
  trackLookupSchema,
} from '../validators/applicationValidator.js';
import { computeEffectiveStatus } from './publicController.js';
import { generateApplicationId } from '../services/applicationIdService.js';
import { queueNotification } from '../services/notificationService.js';

function formatCandidateSafeApplication(app, publicHistory = [], interviews = []) {
  const safeInterviews = interviews.map((iv) => ({
    scheduledAt: iv.scheduledAt,
    durationMinutes: iv.durationMinutes,
    mode: iv.mode,
    locationOrLink: iv.status === 'CANCELLED' ? '' : iv.locationOrLink,
    status: iv.status,
    candidateMessage: iv.candidateMessage,
    updatedAt: iv.updatedAt,
  }));

  return {
    cycle: app.cycle,
    status: app.status,
    submittedAt: app.createdAt,
    updatedAt: app.updatedAt,
    candidate: {
      fullName: app.personalInfo.fullName,
      academicDepartment: app.personalInfo.academicDepartment,
      academicYear: app.personalInfo.academicYear,
    },
    preferences: {
      firstDepartmentName: app.preferences.firstDepartmentName,
      secondDepartmentName: app.preferences.secondDepartmentName || '',
      preferredPositionTitle: app.preferences.preferredPositionTitle || '',
    },
    decision: {
      finalStatus: app.decision?.finalStatus || null,
      decidedAt: app.decision?.decidedAt || null,
      publicMessage: app.decision?.publicMessage || '',
    },
    onboarding:
      app.status === 'SELECTED'
        ? {
            status: app.onboarding?.status || 'NOT_STARTED',
            remarks: app.onboarding?.remarks || '',
          }
        : null,
    timeline: publicHistory.map((h) => ({
      action: h.action,
      toStatus: h.toStatus,
      summary: h.summary,
      at: h.createdAt,
    })),
    interviews: safeInterviews,
  };
}

export async function submitApplication(req, res, next) {
  try {
    const parsed = submitApplicationSchema.parse(req.body);

    const config = await RecruitmentConfig.findOne({ key: 'GLOBAL' }).lean();
    if (!config) {
      return res.status(503).json({
        success: false,
        message: 'Recruitment cycle is not configured yet.',
      });
    }

    const effectiveStatus = computeEffectiveStatus(config);
    if (effectiveStatus === 'CLOSED') {
      return res.status(403).json({
        success: false,
        message: 'Applications are currently closed for this recruitment cycle.',
      });
    }

    // Handle idempotent retry safely before checking duplicates
    if (parsed.idempotencyKey) {
      const existingByKey = await Application.findOne({
        idempotencyKey: parsed.idempotencyKey,
      }).lean();
      if (existingByKey) {
        return res.status(200).json({
          success: true,
          duplicateRetry: true,
          message: 'Your application was already received.',
          data: {
            cycle: existingByKey.cycle,
            status: existingByKey.status,
            submittedAt: existingByKey.createdAt,
            firstDepartmentName: existingByKey.preferences.firstDepartmentName,
            secondDepartmentName: existingByKey.preferences.secondDepartmentName,
            preferredPositionTitle: existingByKey.preferences.preferredPositionTitle,
          },
        });
      }
    }

    // Verify departments & position are active and accepting applications
    const firstDept = await Department.findOne({
      _id: parsed.preferences.firstDepartment,
      isActive: true,
      acceptingApplications: true,
    }).lean();

    if (!firstDept) {
      return res.status(400).json({
        success: false,
        message: 'The selected first domain is no longer accepting applications. Please pick another domain.',
        errors: { 'preferences.firstDepartment': 'Domain unavailable or closed.' },
      });
    }

    let secondDept = null;
    if (parsed.preferences.secondDepartment) {
      if (parsed.preferences.secondDepartment === parsed.preferences.firstDepartment) {
        return res.status(400).json({
          success: false,
          message: 'Second preferred domain must be different from the first.',
          errors: { 'preferences.secondDepartment': 'Choose a different second domain.' },
        });
      }
      secondDept = await Department.findOne({
        _id: parsed.preferences.secondDepartment,
        isActive: true,
        acceptingApplications: true,
      }).lean();
      if (!secondDept) {
        return res.status(400).json({
          success: false,
          message: 'The selected second domain is no longer accepting applications.',
          errors: { 'preferences.secondDepartment': 'Domain unavailable or closed.' },
        });
      }
    }

    let chosenPosition = null;
    if (parsed.preferences.preferredPosition) {
      chosenPosition = await Position.findOne({
        _id: parsed.preferences.preferredPosition,
        department: firstDept._id,
        isActive: true,
      }).lean();
      if (!chosenPosition) {
        return res.status(400).json({
          success: false,
          message: 'Selected position is not active for the chosen first domain.',
          errors: { 'preferences.preferredPosition': 'Position unavailable.' },
        });
      }
    }

    // Pre-check duplicates cleanly (DB unique index remains final concurrency guard)
    const duplicate = await Application.findOne({
      cycle: config.cycle,
      $or: [
        { 'personalInfo.collegeEmail': parsed.personalInfo.collegeEmail },
        { 'personalInfo.registerNumber': parsed.personalInfo.registerNumber },
      ],
    })
      .select('personalInfo.collegeEmail personalInfo.registerNumber')
      .lean();

    if (duplicate) {
      const conflictField =
        duplicate.personalInfo.registerNumber === parsed.personalInfo.registerNumber
          ? 'register number'
          : 'college email';
      return res.status(409).json({
        success: false,
        message: `An application with this ${conflictField} has already been submitted for cycle ${config.cycle}.`,
      });
    }

    let created = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidateRef = generateApplicationId(config.cycle);
      try {
        created = await Application.create({
          applicationId: candidateRef,
          cycle: config.cycle,
          personalInfo: parsed.personalInfo,
          preferences: {
            firstDepartment: firstDept._id,
            firstDepartmentName: firstDept.name,
            secondDepartment: secondDept ? secondDept._id : null,
            secondDepartmentName: secondDept ? secondDept.name : '',
            preferredPosition: chosenPosition ? chosenPosition._id : null,
            preferredPositionTitle: chosenPosition ? chosenPosition.title : '',
            otherInterests: parsed.preferences.otherInterests || '',
          },
          skillsExperience: parsed.skillsExperience,
          motivation: parsed.motivation,
          status: 'SUBMITTED',
          idempotencyKey: parsed.idempotencyKey || undefined,
        });
        break;
      } catch (err) {
        if (err?.code === 11000) {
          const kp = err.keyPattern || {};
          if (kp.applicationId) continue; // Rare random ID collision — retry
          return res.status(409).json({
            success: false,
            message: `An application for this email or register number already exists in cycle ${config.cycle}.`,
          });
        }
        throw err;
      }
    }

    if (!created) {
      return res.status(503).json({
        success: false,
        message: 'Could not allocate a unique application ID. Please try again.',
      });
    }

    await ApplicationHistory.create({
      application: created._id,
      action: 'APPLICATION_SUBMITTED',
      fromStatus: null,
      toStatus: 'SUBMITTED',
      actorType: 'CANDIDATE',
      actorName: created.personalInfo.fullName,
      summary: `Application submitted for ${firstDept.name}${chosenPosition ? ` (${chosenPosition.title})` : ''}.`,
      isPublic: true,
    });

    // Non-blocking notification — submission always succeeds even if email fails
    queueNotification({
      applicationId: created._id,
      recipientEmail: created.personalInfo.collegeEmail,
      eventType: 'APPLICATION_SUBMITTED',
      dedupeKey: `APP_SUBMIT_${created.applicationId}`,
      payload: {
        fullName: created.personalInfo.fullName,
        applicationId: created.applicationId,
        department: firstDept.name,
      },
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      data: {
        cycle: created.cycle,
        status: created.status,
        submittedAt: created.createdAt,
        firstDepartmentName: firstDept.name,
        secondDepartmentName: secondDept ? secondDept.name : '',
        preferredPositionTitle: chosenPosition ? chosenPosition.title : '',
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function trackApplication(req, res, next) {
  try {
    const parsed = trackLookupSchema.parse(req.body);
    const raw = parsed.identifier.trim();
    const isRegNo = /^\d{10,12}$/.test(raw);

    const query = isRegNo
      ? { 'personalInfo.registerNumber': raw }
      : { 'personalInfo.collegeEmail': raw.toLowerCase() };

    const app = await Application.findOne(query).sort({ createdAt: -1 }).lean();

    if (!app) {
      return res.status(404).json({
        success: false,
        message: 'No application found for this college email or register number.',
      });
    }

    const [history, interviews] = await Promise.all([
      ApplicationHistory.find({ application: app._id, isPublic: true })
        .sort({ createdAt: -1 })
        .lean(),
      Interview.find({ application: app._id }).sort({ scheduledAt: -1 }).lean(),
    ]);

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      data: formatCandidateSafeApplication(app, history, interviews),
    });
  } catch (err) {
    return next(err);
  }
}
