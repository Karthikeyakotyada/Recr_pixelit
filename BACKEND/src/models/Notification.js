import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
      index: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    eventType: {
      type: String,
      enum: [
        'APPLICATION_SUBMITTED',
        'SHORTLISTED',
        'INTERVIEW_SCHEDULED',
        'INTERVIEW_RESCHEDULED',
        'INTERVIEW_CANCELLED',
        'SELECTED',
        'WAITLISTED',
        'NOT_SELECTED',
        'TRACKING_OTP',
      ],
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SENT', 'SKIPPED_UNCONFIGURED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    lastError: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    dedupeKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationSchema.index({ status: 1, attempts: 1 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
