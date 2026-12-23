import mongoose from 'mongoose';

const processStageSchema = new mongoose.Schema(
  {
    stepNumber: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 400 },
    timeline: { type: String, trim: true, maxlength: 60, default: '' },
  },
  { _id: false }
);

const benefitSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 400 },
    icon: { type: String, trim: true, default: 'Sparkles' },
  },
  { _id: false }
);

const recruitmentConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'GLOBAL',
    },
    cycle: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      default: '2026-S1',
    },
    status: {
      type: String,
      enum: ['OPEN', 'CLOSING_SOON', 'CLOSED'],
      default: 'OPEN',
    },
    openDate: {
      type: Date,
      default: null,
    },
    closeDate: {
      type: Date,
      default: null,
    },
    hero: {
      badge: { type: String, default: 'PIXELIT RECRUITMENTS • 2026 CYCLE' },
      headlineTop: { type: String, default: 'BEYOND MEMBERSHIP.' },
      headlineAccent: { type: String, default: 'BUILD SOMETHING.' },
      subtitle: {
        type: String,
        default:
          'Join PixelIT. Collaborate with passionate minds, build meaningful experiences, and turn your ideas into impact.',
      },
      primaryCtaText: { type: String, default: 'Apply Now' },
      secondaryCtaText: { type: String, default: 'Explore Departments' },
    },
    about: {
      title: { type: String, default: 'About PixelIT' },
      subtitle: {
        type: String,
        default: 'A student-driven community where technology, creativity, and innovation come together.',
      },
      mission: {
        type: String,
        default:
          'To empower students with hands-on technical, creative, and leadership experiences by building real products and hosting flagship campus initiatives.',
      },
      vision: {
        type: String,
        default:
          'To cultivate a thriving builder ecosystem at Kalasalingam Academy of Research and Education that transforms curiosity into lasting impact.',
      },
      description: {
        type: String,
        default:
          'PixelIT is the flagship tech, design, and innovation community behind hackathons, workshops, coding sprints. Behind every successful event is a dedicated team of builders, designers, organizers, and storytellers.',
      },
      highlights: {
        type: [String],
        default: [
          'Hackathons & innovation conclaves',
          'Hands-on engineering, UI/UX',
          'Real production platforms built by student teams',
          'Cross-disciplinary mentorship & leadership growth',
        ],
      },
    },
    processStages: {
      type: [processStageSchema],
      default: [],
    },
    benefits: {
      type: [benefitSchema],
      default: [],
    },
    contact: {
      email: { type: String, default: 'pixelitkalasalingam@gmail.com' },
      phone: { type: String, default: '+91 7032042390' },
      institution: { type: String, default: 'Kalasalingam Academy of Research and Education, Virudhunagar' },
      socialLinks: {
        instagram: { type: String, default: '' },
        linkedin: { type: String, default: '' },
        github: { type: String, default: '' },
        website: { type: String, default: 'https://pixelitregistrations.vercel.app/' },
      },
    },
    formConfig: {
      allowSecondDepartment: { type: Boolean, default: true },
      requireCollegeEmail: { type: Boolean, default: true },
      requirePortfolioOrLinks: { type: Boolean, default: false },
      academicYears: {
        type: [String],
        default: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Others'],
      },
      collegeDefault: {
        type: String,
        default: 'Kalasalingam Academy of Research and Education',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const RecruitmentConfig =
  mongoose.models.RecruitmentConfig ||
  mongoose.model('RecruitmentConfig', recruitmentConfigSchema);
