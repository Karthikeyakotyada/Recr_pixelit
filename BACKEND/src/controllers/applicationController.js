import { Application } from '../models/Application.js';
import { ApplicationHistory } from '../models/ApplicationHistory.js';
import { Department } from '../models/Department.js';
import { Position } from '../models/Position.js';
import { RecruitmentConfig } from '../models/RecruitmentConfig.js';
import { Interview } from '../models/Interview.js';
import { OtpToken } from '../models/OtpToken.js';
import {
  submitApplicationSchema,
  trackByTokenSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from '../validators/applicationValidator.js';
import { computeEffectiveStatus } from './publicController.js';
import { generateApplicationId } from '../services/applicationIdService.js';
import {
  generateTrackingToken,
  hashSecret,
  safeEqualHex,
  generateOtpCode,
} from '../services/tokenService.js';
import { queueNotification } from '../services/notificationService.js';
import { env } from '../config/env.js';

const OTP_TTL_MS = 10 * 60 * 1000;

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
    applicationId: app.applicationId,
    cycle: app.cycle,
    status: app.status,
    submittedAt: app.createdAt,
    updatedAt: app.updatedAt,
    candidate: {
      fullName: app.personalInfo.fullName,
      registerNumber: app.personalInfo.registerNumber,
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
            applicationId: existingByKey.applicationId,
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
        message: 'The selected first department is no longer accepting applications. Please pick another department.',
        errors: { 'preferences.firstDepartment': 'Department unavailable or closed.' },
      });
    }

    let secondDept = null;
    if (parsed.preferences.secondDepartment) {
      if (parsed.preferences.secondDepartment === parsed.preferences.firstDepartment) {
        return res.status(400).json({
          success: false,
          message: 'Second preferred department must be different from the first.',
          errors: { 'preferences.secondDepartment': 'Choose a different second department.' },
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
          message: 'The selected second department is no longer accepting applications.',
          errors: { 'preferences.secondDepartment': 'Department unavailable or closed.' },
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
          message: 'Selected position is not active for the chosen first department.',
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

    const rawTrackingToken = generateTrackingToken();
    const trackingTokenHash = hashSecret(rawTrackingToken);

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
          trackingTokenHash,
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
        applicationId: created.applicationId,
        cycle: created.cycle,
        status: created.status,
        submittedAt: created.createdAt,
        firstDepartmentName: firstDept.name,
        secondDepartmentName: secondDept ? secondDept.name : '',
        preferredPositionTitle: chosenPosition ? chosenPosition.title : '',
        // Returned ONCE so candidate can save private direct tracking access
        trackingToken: rawTrackingToken,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function trackWithToken(req, res, next) {
  try {
    const parsed = trackByTokenSchema.parse(req.body);
    const app = await Application.findOne({ applicationId: parsed.applicationId })
      .select('+trackingTokenHash')
      .lean();

    if (!app || !safeEqualHex(app.trackingTokenHash, hashSecret(parsed.trackingToken))) {
      return res.status(403).json({
        success: false,
        message: 'Invalid application ID or private tracking token.',
      });
    }

    const [history, interviews] = await Promise.all([
      ApplicationHistory.find({ application: app._id, isPublic: true })
        .sort({ createdAt: -1 })
        .lean(),
      Interview.find({ application: app._id }).sort({ scheduledAt: -1 }).lean(),
    ]);

    return res.json({
      success: true,
      data: formatCandidateSafeApplication(app, history, interviews),
    });
  } catch (err) {
    return next(err);
  }
}

export async function requestTrackingOtp(req, res, next) {
  try {
    const parsed = requestOtpSchema.parse(req.body);

    const app = await Application.findOne({
      applicationId: parsed.applicationId,
      $or: [
        { 'personalInfo.collegeEmail': parsed.email },
        { 'personalInfo.personalEmail': parsed.email },
      ],
    })
      .select('_id applicationId personalInfo.fullName personalInfo.collegeEmail')
      .lean();

    // Always return generic success message to prevent account/application enumeration
    if (!app) {
      return res.json({
        success: true,
        message: 'If the application ID and email match our records, a 6-digit verification code has been issued.',
        emailConfigured: env.isSmtpConfigured,
      });
    }

    const otpCode = generateOtpCode();
    const codeHash = hashSecret(`${parsed.applicationId}:${otpCode}`);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await OtpToken.updateMany(
      { applicationId: app.applicationId, consumedAt: null },
      { $set: { consumedAt: new Date() } }
    );

    await OtpToken.create({
      applicationId: app.applicationId,
      email: parsed.email,
      codeHash,
      expiresAt,
    });

    await queueNotification({
      applicationId: app._id,
      recipientEmail: parsed.email,
      eventType: 'TRACKING_OTP',
      dedupeKey: `OTP_${app.applicationId}_${Date.now()}`,
      payload: {
        fullName: app.personalInfo.fullName,
        applicationId: app.applicationId,
        otpCode,
      },
    });

    return res.json({
      success: true,
      message: env.isSmtpConfigured
        ? 'If the application ID and email match our records, a 6-digit verification code has been sent to your email.'
        : 'Email delivery is not configured in this environment. Use your private tracking token from the confirmation page to view status.',
      emailConfigured: env.isSmtpConfigured,
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyTrackingOtp(req, res, next) {
  try {
    const parsed = verifyOtpSchema.parse(req.body);

    const tokenDoc = await OtpToken.findOne({
      applicationId: parsed.applicationId,
      email: parsed.email,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!tokenDoc) {
      return res.status(401).json({
        success: false,
        message: 'Verification code is invalid or has expired. Please request a new code.',
      });
    }

    if (tokenDoc.attempts >= tokenDoc.maxAttempts) {
      tokenDoc.consumedAt = new Date();
      await tokenDoc.save();
      return res.status(429).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      });
    }

    const expectedHash = hashSecret(`${parsed.applicationId}:${parsed.code}`);
    if (!safeEqualHex(tokenDoc.codeHash, expectedHash)) {
      tokenDoc.attempts += 1;
      await tokenDoc.save();
      return res.status(401).json({
        success: false,
        message: 'Incorrect verification code.',
      });
    }

    tokenDoc.consumedAt = new Date();
    await tokenDoc.save();

    const app = await Application.findOne({ applicationId: parsed.applicationId }).lean();
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const [history, interviews] = await Promise.all([
      ApplicationHistory.find({ application: app._id, isPublic: true })
        .sort({ createdAt: -1 })
        .lean(),
      Interview.find({ application: app._id }).sort({ scheduledAt: -1 }).lean(),
    ]);

    return res.json({
      success: true,
      data: formatCandidateSafeApplication(app, history, interviews),
    });
  } catch (err) {
    return next(err);
  }
}
