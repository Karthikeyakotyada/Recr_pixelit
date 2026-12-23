import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    tagline: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    icon: {
      type: String,
      trim: true,
      default: 'Code2',
    },
    skills: {
      type: [String],
      default: [],
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: 600,
      default: 'Open to all years and branches with curiosity and commitment.',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    acceptingApplications: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

departmentSchema.index({ isActive: 1, order: 1 });

export const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
