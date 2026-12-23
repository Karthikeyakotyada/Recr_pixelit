import { Interview } from '../models/Interview.js';
import { Application } from '../models/Application.js';
import { ApplicationHistory } from '../models/ApplicationHistory.js';
import {
  scheduleInterviewSchema,
  rescheduleInterviewSchema,
  cancelInterviewSchema,
  interviewFeedbackSchema,
} from '../validators/adminValidator.js';
import { queueNotification } from '../services/notificationService.js';

function formatReadableDate(date) {
  return new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

export async function listInterviews(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.applicationId) {
      filter.applicationRefId = String(req.query.applicationId).toUpperCase().trim();
    }

    const items = await Interview.find(filter)
      .select('+privateNotes +feedback')
      .populate('application', 'applicationId personalInfo.fullName personalInfo.collegeEmail preferences.firstDepartmentName status')
      .sort({ scheduledAt: 1 })
      .limit(200)
      .lean();

    return res.json({
      success: true,
      data: items.map((iv) => ({
        id: iv._id.toString(),
        applicationId: iv.applicationRefId,
        candidateName: iv.application?.personalInfo?.fullName || 'Candidate',
        candidateEmail: iv.application?.personalInfo?.collegeEmail || '',
        department: iv.application?.preferences?.firstDepartmentName || '',
        applicationStatus: iv.application?.status || '',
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
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function scheduleInterview(req, res, next) {
  try {
    const parsed = scheduleInterviewSchema.parse(req.body);
    const scheduledDate = new Date(parsed.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid interview date/time.' });
    }

    const app = await Application.findOne({ applicationId: parsed.applicationId.toUpperCase() });
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const interview = await Interview.create({
      application: app._id,
      applicationRefId: app.applicationId,
      scheduledAt: scheduledDate,
      durationMinutes: parsed.durationMinutes,
      mode: parsed.mode,
      locationOrLink: parsed.locationOrLink,
      interviewer: parsed.interviewerId || null,
      interviewerName: parsed.interviewerName,
      status: 'SCHEDULED',
      candidateMessage: parsed.candidateMessage,
      privateNotes: parsed.privateNotes,
      history: [
        {
          event: 'SCHEDULED',
          scheduledAt: scheduledDate,
          locationOrLink: parsed.locationOrLink,
          status: 'SCHEDULED',
          note: `Scheduled with ${parsed.interviewerName}`,
          changedBy: req.admin._id,
          changedByName: req.admin.name,
        },
      ],
    });

    const fromStatus = app.status;
    if (!['SELECTED', 'WAITLISTED', 'NOT_SELECTED'].includes(app.status)) {
      app.status = 'INTERVIEW_SCHEDULED';
      await app.save();
    }

    await ApplicationHistory.create({
      application: app._id,
      action: 'INTERVIEW_SCHEDULED',
      fromStatus,
      toStatus: app.status,
      actorType: 'ADMIN',
      actor: req.admin._id,
      actorName: req.admin.name,
      summary: `Interview scheduled for ${formatReadableDate(scheduledDate)} (${parsed.mode}).`,
      isPublic: true,
    });

    queueNotification({
      applicationId: app._id,
      recipientEmail: app.personalInfo.collegeEmail,
      eventType: 'INTERVIEW_SCHEDULED',
      dedupeKey: `IV_SCHED_${interview._id}`,
      payload: {
        fullName: app.personalInfo.fullName,
        applicationId: app.applicationId,
        scheduledAtText: `${formatReadableDate(scheduledDate)} IST`,
        mode: parsed.mode,
        locationOrLink: parsed.locationOrLink,
        candidateMessage: parsed.candidateMessage,
      },
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Interview scheduled.',
      data: { id: interview._id.toString(), applicationId: app.applicationId, status: interview.status },
    });
  } catch (err) {
    return next(err);
  }
}

export async function rescheduleInterview(req, res, next) {
  try {
    const parsed = rescheduleInterviewSchema.parse(req.body);
    const interview = await Interview.findById(req.params.id).populate('application');
    if (!interview) {
      return res.status(404).json({ success: false, message: 'Interview record not found.' });
    }

    const newDate = new Date(parsed.scheduledAt);
    if (Number.isNaN(newDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid new date/time.' });
    }

    const prevDate = interview.scheduledAt;
    interview.scheduledAt = newDate;
    if (parsed.durationMinutes) interview.durationMinutes = parsed.durationMinutes;
    if (parsed.mode) interview.mode = parsed.mode;
    if (parsed.locationOrLink) interview.locationOrLink = parsed.locationOrLink;
    if (parsed.interviewerName) interview.interviewerName = parsed.interviewerName;
    if (parsed.candidateMessage !== undefined) interview.candidateMessage = parsed.candidateMessage;
    interview.status = 'RESCHEDULED';
    interview.history.push({
      event: 'RESCHEDULED',
      scheduledAt: newDate,
      locationOrLink: interview.locationOrLink,
      status: 'RESCHEDULED',
      note: parsed.note || `Moved from ${formatReadableDate(prevDate)} to ${formatReadableDate(newDate)}`,
      changedBy: req.admin._id,
      changedByName: req.admin.name,
    });
    await interview.save();

    if (interview.application) {
      await ApplicationHistory.create({
        application: interview.application._id,
        action: 'INTERVIEW_RESCHEDULED',
        fromStatus: interview.application.status,
        toStatus: interview.application.status,
        actorType: 'ADMIN',
        actor: req.admin._id,
        actorName: req.admin.name,
        summary: `Interview rescheduled to ${formatReadableDate(newDate)}.`,
        isPublic: true,
      });

      queueNotification({
        applicationId: interview.application._id,
        recipientEmail: interview.application.personalInfo.collegeEmail,
        eventType: 'INTERVIEW_RESCHEDULED',
        dedupeKey: `IV_RESCHED_${interview._id}_${interview.history.length}`,
        payload: {
          fullName: interview.application.personalInfo.fullName,
          applicationId: interview.application.applicationId,
          scheduledAtText: `${formatReadableDate(newDate)} IST`,
          mode: interview.mode,
          locationOrLink: interview.locationOrLink,
          candidateMessage: parsed.candidateMessage,
        },
      }).catch(() => {});
    }

    return res.json({ success: true, message: 'Interview rescheduled.' });
  } catch (err) {
    return next(err);
  }
}

export async function cancelInterview(req, res, next) {
  try {
    const parsed = cancelInterviewSchema.parse(req.body);
    const interview = await Interview.findById(req.params.id).populate('application');
    if (!interview) {
      return res.status(404).json({ success: false, message: 'Interview record not found.' });
    }

    interview.status = 'CANCELLED';
    if (parsed.candidateMessage) interview.candidateMessage = parsed.candidateMessage;
    interview.history.push({
      event: 'CANCELLED',
      scheduledAt: interview.scheduledAt,
      locationOrLink: interview.locationOrLink,
      status: 'CANCELLED',
      note: parsed.note || 'Interview cancelled.',
      changedBy: req.admin._id,
      changedByName: req.admin.name,
    });
    await interview.save();

    if (interview.application) {
      await ApplicationHistory.create({
        application: interview.application._id,
        action: 'INTERVIEW_CANCELLED',
        fromStatus: interview.application.status,
        toStatus: interview.application.status,
        actorType: 'ADMIN',
        actor: req.admin._id,
        actorName: req.admin.name,
        summary: parsed.candidateMessage
          ? `Interview cancelled: ${parsed.candidateMessage}`
          : 'Interview slot was cancelled.',
        isPublic: true,
      });

      queueNotification({
        applicationId: interview.application._id,
        recipientEmail: interview.application.personalInfo.collegeEmail,
        eventType: 'INTERVIEW_CANCELLED',
        dedupeKey: `IV_CANCEL_${interview._id}_${interview.history.length}`,
        payload: {
          fullName: interview.application.personalInfo.fullName,
          applicationId: interview.application.applicationId,
          candidateMessage: parsed.candidateMessage,
        },
      }).catch(() => {});
    }

    return res.json({ success: true, message: 'Interview cancelled.' });
  } catch (err) {
    return next(err);
  }
}

export async function recordInterviewFeedback(req, res, next) {
  try {
    const parsed = interviewFeedbackSchema.parse(req.body);
    const interview = await Interview.findById(req.params.id).select('+privateNotes +feedback');
    if (!interview) {
      return res.status(404).json({ success: false, message: 'Interview record not found.' });
    }

    if (parsed.status) interview.status = parsed.status;
    if (parsed.feedback !== undefined) interview.feedback = parsed.feedback;
    if (parsed.privateNotes !== undefined) interview.privateNotes = parsed.privateNotes;
    if (parsed.scores) {
      interview.scores = {
        ...interview.scores?.toObject?.(),
        ...parsed.scores,
      };
    }

    interview.history.push({
      event: 'FEEDBACK_RECORDED',
      scheduledAt: interview.scheduledAt,
      locationOrLink: interview.locationOrLink,
      status: interview.status,
      note: 'Evaluation scores and private notes updated.',
      changedBy: req.admin._id,
      changedByName: req.admin.name,
    });
    await interview.save();

    return res.json({
      success: true,
      message: 'Interview evaluation saved.',
      data: {
        status: interview.status,
        scores: interview.scores,
        feedback: interview.feedback,
        privateNotes: interview.privateNotes,
      },
    });
  } catch (err) {
    return next(err);
  }
}
