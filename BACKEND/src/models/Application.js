import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'WAITLISTED',
  'NOT_SELECTED',
];

const internalNoteSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    cycle: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    personalInfo: {
      fullName: { type: String, required: true, trim: true, maxlength: 120 },
      collegeEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 180 },
      personalEmail: { type: String, lowercase: true, trim: true, maxlength: 180, default: '' },
      registerNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 32 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      academicDepartment: { type: String, required: true, trim: true, maxlength: 100 },
      academicYear: { type: String, required: true, trim: true, maxlength: 30 },
      collegeName: { type: String, trim: true, maxlength: 180, default: 'Kalasalingam Academy of Research and Education' },
    },
    preferences: {
      firstDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
      firstDepartmentName: { type: String, required: true, trim: true },
      secondDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
      secondDepartmentName: { type: String, trim: true, default: '' },
      preferredPosition: { type: mongoose.Schema.Types.ObjectId, ref: 'Position', default: null },
      preferredPositionTitle: { type: String, trim: true, default: '' },
      otherInterests: { type: String, trim: true, maxlength: 600, default: '' },
    },
    skillsExperience: {
      technicalSkills: { type: [String], default: [] },
      creativeSkills: { type: [String], default: [] },
      previousExperience: { type: String, trim: true, maxlength: 2000, default: '' },
      previousClubParticipation: { type: String, trim: true, maxlength: 1500, default: '' },
      projectsAndAchievements: { type: String, trim: true, maxlength: 2500, default: '' },
      githubUrl: { type: String, trim: true, maxlength: 300, default: '' },
      linkedinUrl: { type: String, trim: true, maxlength: 300, default: '' },
      portfolioUrl: { type: String, trim: true, maxlength: 300, default: '' },
    },
    motivation: {
      whyJoin: { type: String, required: true, trim: true, maxlength: 2500 },
      contribution: { type: String, required: true, trim: true, maxlength: 2500 },
      expectations: { type: String, required: true, trim: true, maxlength: 2000 },
      additionalInfo: { type: String, trim: true, maxlength: 1500, default: '' },
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'SUBMITTED',
      index: true,
    },
    assignedReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    internalNotes: {
      type: [internalNoteSchema],
      default: [],
      select: false,
    },
    decision: {
      finalStatus: {
        type: String,
        enum: ['SELECTED', 'WAITLISTED', 'NOT_SELECTED', null],
        default: null,
      },
      decidedAt: { type: Date, default: null },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
      publicMessage: { type: String, trim: true, maxlength: 1000, default: '' },
      internalDecisionReason: { type: String, trim: true, maxlength: 1000, default: '', select: false },
    },
    onboarding: {
      status: {
        type: String,
        enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'],
        default: 'NOT_STARTED',
      },
      remarks: { type: String, trim: true, maxlength: 1000, default: '' },
      completedAt: { type: Date, default: null },
    },
    trackingTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 100,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate applications within the same recruitment cycle at DB level
applicationSchema.index({ cycle: 1, 'personalInfo.collegeEmail': 1 }, { unique: true });
applicationSchema.index({ cycle: 1, 'personalInfo.registerNumber': 1 }, { unique: true });
applicationSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ 'preferences.firstDepartment': 1, status: 1 });
applicationSchema.index({ 'personalInfo.academicYear': 1 });
applicationSchema.index({ createdAt: -1 });

export const Application =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);
