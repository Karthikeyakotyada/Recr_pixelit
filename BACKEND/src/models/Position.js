import mongoose from 'mongoose';

const positionSchema = new mongoose.Schema(
  {
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    vacancies: {
      type: Number,
      min: 0,
      default: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

positionSchema.index({ department: 1, isActive: 1 });
positionSchema.index({ department: 1, title: 1 }, { unique: true });

export const Position = mongoose.models.Position || mongoose.model('Position', positionSchema);
