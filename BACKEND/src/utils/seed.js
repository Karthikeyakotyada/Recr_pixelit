import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { Department } from '../models/Department.js';
import { FAQ } from '../models/FAQ.js';
import { RecruitmentConfig } from '../models/RecruitmentConfig.js';

const DEFAULT_DEPARTMENTS = [
  {
    name: 'Web Dev',
    slug: 'web-dev',
    tagline: 'Craft fast, responsive platforms that power PixelIT events and portals.',
    description:
      'Build and maintain PixelIT’s public websites, registration portals, dashboards, and internal tools using modern React, Node.js, and cloud infrastructure.',
    icon: 'Globe',
    skills: ['HTML/CSS', 'JavaScript', 'React', 'Tailwind CSS', 'Node.js', 'REST APIs'],
    responsibilities: [
      'Design and ship accessible, mobile-first web interfaces',
      'Integrate frontend features cleanly with Express and MongoDB APIs',
      'Maintain performance, security, and deployments on Vercel',
    ],
    eligibility: 'Open to all years with foundational HTML, CSS, or JavaScript skills.',
    order: 1,
  },
  {
    name: 'Design Team',
    slug: 'design-team',
    tagline: 'Shape PixelIT’s visual identity across posters, UI mockups, and brand assets.',
    description:
      'Own the creative direction for every campaign—from sleek UI prototypes and brand posters to social media creatives and stage decks.',
    icon: 'Palette',
    skills: ['Figma', 'Photoshop', 'Illustrator', 'Canva', 'UI/UX', 'Branding'],
    responsibilities: [
      'Create cohesive event branding, posters, and social media visuals',
      'Design UI mockups in Figma consistent with PixelIT’s design system',
      'Craft clean presentation decks and visual assets for club events',
    ],
    eligibility: 'Share any sample work, Behance/Dribbble, or Drive link if available.',
    order: 2,
  },
  {
    name: 'Media Team',
    slug: 'media-team',
    tagline: 'Capture moments and tell PixelIT’s story through photos, reels, and edits.',
    description:
      'Cover PixelIT events behind the lens—shooting event photography, editing recap reels, teasers, and motion graphics that bring campaigns to life.',
    icon: 'Camera',
    skills: ['Photography', 'Videography', 'Video Editing', 'Reels', 'Motion Graphics'],
    responsibilities: [
      'Capture event photography and video coverage across campus programs',
      'Edit engaging recap reels, teasers, and promotional clips',
      'Maintain and organize media archives for campaigns and social posts',
    ],
    eligibility: 'Share any sample edits, reels, or photography work if available.',
    order: 3,
  },
  {
    name: 'Event Management',
    slug: 'event-management',
    tagline: 'Orchestrate flagship hackathons, workshops, and unforgettable experiences.',
    description:
      'Turn big ideas into seamless live events—planning timelines, coordinating venues, managing participants, and keeping show-day energy high.',
    icon: 'CalendarCheck',
    skills: ['Planning', 'Coordination', 'Communication', 'Time Management', 'Hosting'],
    responsibilities: [
      'Plan event schedules, check-in workflows, and room allocations',
      'Coordinate judges, speakers, volunteers, and stage transitions',
      'Host sessions and resolve on-ground participant queries calmly',
    ],
    eligibility: 'Open to all years. Enthusiasm and reliability matter most.',
    order: 4,
  },
];

const DEFAULT_PROCESS = [
  {
    stepNumber: 1,
    title: 'Application Submission',
    description: 'Complete the 5-step application with your preferences, skills, and motivation.',
    timeline: 'Day 1',
  },
  {
    stepNumber: 2,
    title: 'Application Review',
    description: 'Domain leads carefully evaluate every submission for curiosity and potential.',
    timeline: '2–3 Days',
  },
  {
    stepNumber: 3,
    title: 'Shortlisting',
    description: 'Strong-fit candidates receive an email and portal status update for the next round.',
    timeline: 'Week 1',
  },
  {
    stepNumber: 4,
    title: 'Interview / Evaluation',
    description: 'A friendly conversation or small practical prompt with the domain panel.',
    timeline: 'Week 2',
  },
  {
    stepNumber: 5,
    title: 'Final Selection',
    description: 'Decisions are finalized explicitly and shared with selected and waitlisted applicants.',
    timeline: 'Week 2–3',
  },
  {
    stepNumber: 6,
    title: 'Onboarding',
    description: 'Welcome session, team introductions, repo/tool access, and your first PixelIT mission.',
    timeline: 'Week 3',
  },
];

const DEFAULT_BENEFITS = [
  {
    title: 'Real-World Experience',
    description: 'Work on live production web apps, design systems, and national-level events used by hundreds of students.',
    icon: 'Rocket',
  },
  {
    title: 'Team Collaboration',
    description: 'Work alongside our experienced PixelIT seniors, collaborating with a passionate team of developers, designers, planners, and storytellers across different domains.',
    icon: 'Users',
  },
  {
    title: 'Tech & Creative Exposure',
    description: 'Gain practical mastery in modern frameworks, Figma, media production, and event operations.',
    icon: 'Cpu',
  },
  {
    title: 'Event Organization',
    description: 'Step behind the scenes to plan and run flagship hackathons, workshops, and innovation conclaves.',
    icon: 'CalendarCheck',
  },
  {
    title: 'Leadership Growth',
    description: 'Own real responsibilities early, mentor peers, and grow into core leadership roles.',
    icon: 'Award',
  },
  {
    title: 'Personality Development',
    description: 'Build confidence, communication, and collaboration skills through real teamwork and events.',
    icon: 'Briefcase',
  },
];

const DEFAULT_FAQS = [
  {
    question: 'Who can apply to PixelIT Recruitments?',
    answer:
      'Students from 1st and 2nd years who are passionate about web development, design, media, or event management are welcome to apply.',
    category: 'Eligibility',
    order: 1,
  },
  {
    question: 'Can I apply to more than one domain?',
    answer:
      'Yes! You can choose a first preferred domain and an optional second preferred domain in Step 2 of the application form.',
    category: 'Application',
    order: 2,
  },
  {
    question: 'Do I need prior experience or a portfolio to join?',
    answer:
      'Prior experience is helpful, especially for technical or design roles, but curiosity, consistency, and willingness to learn matter just as much.',
    category: 'Eligibility',
    order: 3,
  },
  {
    question: 'How do I check my application status?',
    answer:
      'Visit the Track Status page and enter your college email (@klu.ac.in) or register number to instantly check your application status.',
    category: 'Tracking',
    order: 4,
  },
  {
    question: 'Can I submit two applications in the same cycle?',
    answer:
      'No. Each candidate can submit one application per recruitment cycle, enforced by both your college email and register number.',
    category: 'Application',
    order: 5,
  },
  {
    question: 'What happens after I am shortlisted?',
    answer:
      'You will receive an interview schedule showing the date, time, mode, and meeting link or room. Updates always appear in your secure status portal.',
    category: 'Selection',
    order: 6,
  },
];

export async function runSeed({ closeConnection = false } = {}) {
  await connectDB();

  // Seed RecruitmentConfig if missing
  const existingConfig = await RecruitmentConfig.findOne({ key: 'GLOBAL' });
  if (!existingConfig) {
    await RecruitmentConfig.create({
      key: 'GLOBAL',
      cycle: env.defaultCycle,
      status: 'OPEN',
      processStages: DEFAULT_PROCESS,
      benefits: DEFAULT_BENEFITS,
    });
    console.log('[Seed] Created default RecruitmentConfig');
  }

  // Seed Domains idempotently
  for (const fields of DEFAULT_DEPARTMENTS) {
    const existing = await Department.findOne({ slug: fields.slug });
    if (!existing) {
      const dept = await Department.create(fields);
      console.log(`[Seed] Created domain: ${dept.name}`);
    }
  }

  // Seed FAQs if collection is empty
  const faqCount = await FAQ.countDocuments();
  if (faqCount === 0) {
    await FAQ.insertMany(DEFAULT_FAQS);
    console.log(`[Seed] Created ${DEFAULT_FAQS.length} default FAQs`);
  }

  // Optional one-time superadmin bootstrap from environment variables ONLY (never hardcoded)
  const { name, username, email, password } = env.seedAdmin;
  if (username && email && password) {
    const existingAdmin = await Admin.findOne({
      $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
    });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(password, 12);
      await Admin.create({
        name: name || 'PixelIT Super Admin',
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        passwordHash,
        role: 'superadmin',
        isActive: true,
      });
      console.log(`[Seed] Bootstrapped superadmin account: ${username.toLowerCase()}`);
    }
  }

  if (closeConnection) {
    await disconnectDB();
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  runSeed({ closeConnection: true })
    .then(() => {
      console.log('[Seed] Completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
