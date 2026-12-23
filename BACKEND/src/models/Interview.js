import mongoose from 'mongoose';

const interviewHistoryEntrySchema = new mongoose.Schema(
  {
    event: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, default: null },
    locationOrLink: { type: String, trim: true, default: '' },
    status: { type: String, trim: true, default: '' },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    changedByName: { type: String, trim: true, default: 'Admin' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    applicationRefId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    durationMinutes: {
      type: Number,
      min: 10,
      max: 180,
      default: 30,
    },
    mode: {
      type: String,
      enum: ['ONLINE', 'IN_PERSON'],
      default: 'ONLINE',
    },
    locationOrLink: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    interviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    interviewerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ['SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
      default: 'SCHEDULED',
      index: true,
    },
    candidateMessage: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    // Private evaluation fields — never returned to candidates
    privateNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
      select: false,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
      select: false,
    },
    scores: {
      technical: { type: Number, min: 0, max: 10, default: null },
      communication: { type: Number, min: 0, max: 10, default: null },
      problemSolving: { type: Number, min: 0, max: 10, default: null },
      cultureFit: { type: Number, min: 0, max: 10, default: null },
      overall: { type: Number, min: 0, max: 10, default: null },
    },
    history: {
      type: [interviewHistoryEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

interviewSchema.index({ scheduledAt: 1, status: 1 });
interviewSchema.index({ interviewer: 1, scheduledAt: 1 });

export const Interview = mongoose.models.Interview || mongoose.model('Interview', interviewSchema);
