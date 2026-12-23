import { Notification } from '../models/Notification.js';
import { buildPixelItEmailHtml, sendMail } from './emailService.js';

function buildTemplate(eventType, payload = {}) {
  const name = payload.fullName || 'Candidate';
  const ref = payload.applicationId || '';

  switch (eventType) {
    case 'APPLICATION_SUBMITTED':
      return {
        subject: `Application Received | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Application Received',
          title: 'Your PixelIT application is in!',
          greeting: `Hi ${name},`,
          bodyLines: [
            `Thank you for applying to PixelIT${payload.department ? ` (${payload.department})` : ''}. Our team has received your submission and it is queued for review.`,
            'To track your application status anytime, visit the Track Status page and enter your college email (@klu.ac.in) or register number.',
          ],
        }),
        text: `Hi ${name}, your PixelIT application has been received. Track your status anytime using your college email (@klu.ac.in) or register number.`,
      };
    case 'SHORTLISTED':
      return {
        subject: `You're Shortlisted — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Shortlisted',
          title: 'Congratulations! You have been shortlisted.',
          greeting: `Hi ${name},`,
          bodyLines: [
            'Our review team was impressed by your application and shortlisted you for the next stage of PixelIT Recruitments.',
            'Watch your inbox and the tracking portal for interview schedule details.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, you have been shortlisted for PixelIT (${ref}).`,
      };
    case 'INTERVIEW_SCHEDULED':
      return {
        subject: `Interview Scheduled — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Interview Scheduled',
          title: 'Your PixelIT interview has been scheduled',
          greeting: `Hi ${name},`,
          bodyLines: [
            `Date & Time: ${payload.scheduledAtText || 'See portal'}`,
            `Mode: ${payload.mode || 'ONLINE'}`,
            `Location / Link: ${payload.locationOrLink || 'Check tracking portal'}`,
            payload.candidateMessage || 'Please join 5 minutes early.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, your PixelIT interview (${ref}) is scheduled for ${payload.scheduledAtText}. Location/Link: ${payload.locationOrLink}`,
      };
    case 'INTERVIEW_RESCHEDULED':
      return {
        subject: `Interview Rescheduled — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Interview Rescheduled',
          title: 'Your PixelIT interview has been rescheduled',
          greeting: `Hi ${name},`,
          bodyLines: [
            `Updated Date & Time: ${payload.scheduledAtText || 'See portal'}`,
            `Mode: ${payload.mode || 'ONLINE'}`,
            `Location / Link: ${payload.locationOrLink || 'Check tracking portal'}`,
            payload.candidateMessage || 'We apologize for any inconvenience.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, your PixelIT interview (${ref}) has been rescheduled to ${payload.scheduledAtText}.`,
      };
    case 'INTERVIEW_CANCELLED':
      return {
        subject: `Interview Cancelled — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Interview Update',
          title: 'Your scheduled interview was cancelled',
          greeting: `Hi ${name},`,
          bodyLines: [
            payload.candidateMessage ||
              'Your previously scheduled interview slot has been cancelled. Our team will reach out with updates.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, your PixelIT interview (${ref}) was cancelled.`,
      };
    case 'SELECTED':
      return {
        subject: `Welcome to PixelIT! — ${ref}`,
        html: buildPixelItEmailHtml({
          badge: 'Selected',
          title: 'Welcome to PixelIT!',
          greeting: `Congratulations ${name},`,
          bodyLines: [
            `We are thrilled to share that you have been selected to join PixelIT${payload.department ? ` — ${payload.department}` : ''}!`,
            payload.publicMessage || 'Our onboarding coordinators will reach out shortly with next steps.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Congratulations ${name}! You have been selected for PixelIT (${ref}).`,
      };
    case 'WAITLISTED':
      return {
        subject: `Application Waitlisted — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Waitlisted',
          title: 'Your application has been placed on the waitlist',
          greeting: `Hi ${name},`,
          bodyLines: [
            'Thank you for the energy and time you invested in PixelIT Recruitments.',
            payload.publicMessage ||
              'You are currently on our waitlist. We will notify you promptly if a spot opens up.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, your PixelIT application (${ref}) has been waitlisted.`,
      };
    case 'NOT_SELECTED':
      return {
        subject: `Recruitment Decision — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Decision Update',
          title: 'Thank you for applying to PixelIT',
          greeting: `Hi ${name},`,
          bodyLines: [
            'We genuinely appreciate your interest in joining PixelIT and the effort behind your application.',
            payload.publicMessage ||
              'Unfortunately, we are unable to offer a spot in this cycle. We strongly encourage you to participate in our events and apply again in future cycles.',
          ],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Hi ${name}, thank you for applying to PixelIT (${ref}). We could not offer a spot this cycle.`,
      };
    case 'TRACKING_OTP':
      return {
        subject: `Your Verification Code — ${ref} | PixelIT Recruitments`,
        html: buildPixelItEmailHtml({
          badge: 'Verification Code',
          title: 'One-Time Verification Code',
          greeting: `Hi ${name},`,
          bodyLines: [
            `Use the code below to securely view your application status for ${ref}.`,
            'This code expires in 10 minutes. If you did not request it, you can ignore this email.',
          ],
          highlightLabel: '6-Digit Verification Code',
          highlightValue: payload.otpCode || '',
        }),
        text: `Your PixelIT verification code for ${ref} is ${payload.otpCode}. It expires in 10 minutes.`,
      };
    default:
      return {
        subject: `PixelIT Recruitments Update — ${ref}`,
        html: buildPixelItEmailHtml({
          badge: 'Update',
          title: 'Application Update',
          greeting: `Hi ${name},`,
          bodyLines: ['Your PixelIT application has an update. Please check the tracking portal.'],
          highlightLabel: 'Application Reference ID',
          highlightValue: ref,
        }),
        text: `Your PixelIT application (${ref}) has an update.`,
      };
  }
}

async function deliverNotificationRecord(notification) {
  const { subject, html, text } = buildTemplate(notification.eventType, notification.payload);
  notification.attempts += 1;

  try {
    const result = await sendMail({
      to: notification.recipientEmail,
      subject: notification.subject || subject,
      html,
      text,
    });

    if (result.skipped) {
      notification.status = 'SKIPPED_UNCONFIGURED';
      notification.lastError = result.reason || 'SMTP not configured';
    } else {
      notification.status = 'SENT';
      notification.sentAt = new Date();
      notification.lastError = '';
    }
  } catch (err) {
    notification.status = 'FAILED';
    notification.lastError = String(err.message || 'Email send failed').slice(0, 900);
  }

  await notification.save();
  return notification;
}

/**
 * Queues and attempts to deliver a notification idempotently.
 * Never throws or blocks primary request workflows when email fails.
 */
export async function queueNotification({
  applicationId = null,
  recipientEmail,
  eventType,
  dedupeKey,
  payload = {},
}) {
  if (!recipientEmail || !dedupeKey) return null;

  const template = buildTemplate(eventType, payload);

  try {
    let record = await Notification.findOne({ dedupeKey });
    if (record) {
      return record;
    }

    record = await Notification.create({
      application: applicationId,
      recipientEmail: recipientEmail.toLowerCase().trim(),
      eventType,
      subject: template.subject,
      dedupeKey,
      payload,
      status: 'PENDING',
    });

    // Attempt immediate delivery without failing caller
    return await deliverNotificationRecord(record);
  } catch (err) {
    // Duplicate dedupeKey race condition is safe to ignore
    if (err?.code === 11000) {
      return Notification.findOne({ dedupeKey }).catch(() => null);
    }
    console.error('[Notification] Failed to queue notification:', err.message);
    return null;
  }
}

export async function retryNotificationById(notificationId) {
  const record = await Notification.findById(notificationId);
  if (!record) return null;
  if (record.status === 'SENT') return record;
  return deliverNotificationRecord(record);
}

export async function retryFailedNotifications(limit = 20) {
  const records = await Notification.find({
    status: 'FAILED',
    attempts: { $lt: 3 },
  })
    .sort({ updatedAt: 1 })
    .limit(limit);

  const results = [];
  for (const rec of records) {
    results.push(await deliverNotificationRecord(rec));
  }
  return results;
}
