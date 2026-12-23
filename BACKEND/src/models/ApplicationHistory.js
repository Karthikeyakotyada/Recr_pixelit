import mongoose from 'mongoose';
import { APPLICATION_STATUSES } from './Application.js';

const applicationHistorySchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    fromStatus: {
      type: String,
      enum: [...APPLICATION_STATUSES, null],
      default: null,
    },
    toStatus: {
      type: String,
      enum: [...APPLICATION_STATUSES, null],
      default: null,
    },
    actorType: {
      type: String,
      enum: ['CANDIDATE', 'ADMIN', 'SYSTEM'],
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    actorName: {
      type: String,
      trim: true,
      default: 'System',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

applicationHistorySchema.index({ application: 1, createdAt: -1 });

export const ApplicationHistory =
  mongoose.models.ApplicationHistory ||
  mongoose.model('ApplicationHistory', applicationHistorySchema);
