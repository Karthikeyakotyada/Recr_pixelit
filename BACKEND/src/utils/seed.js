import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { Department } from '../models/Department.js';
import { Position } from '../models/Position.js';
import { FAQ } from '../models/FAQ.js';
import { RecruitmentConfig } from '../models/RecruitmentConfig.js';

const DEFAULT_DEPARTMENTS = [
  {
    name: 'Web Development',
    slug: 'web-development',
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
    positions: [
      { title: 'Frontend Developer', vacancies: 4, description: 'React, Tailwind CSS, animations, and responsive UI.' },
      { title: 'Full-Stack Developer', vacancies: 3, description: 'End-to-end features across React, Express, and MongoDB.' },
    ],
  },
  {
    name: 'Technical / Development',
    slug: 'technical-development',
    tagline: 'Solve engineering challenges, mentor peers, and lead coding tracks.',
    description:
      'Drive PixelIT’s hackathons, coding sprints, backend architectures, automation scripts, and technical workshops across emerging domains.',
    icon: 'Code2',
    skills: ['Python', 'JavaScript', 'Data Structures', 'Git', 'APIs', 'Cloud / DevOps'],
    responsibilities: [
      'Author problem statements and technical resources for events',
      'Lead hands-on coding sessions and peer debugging clinics',
      'Build reliable automation and evaluation tooling',
    ],
    eligibility: 'Open to all branches with strong problem-solving curiosity.',
    order: 2,
    positions: [
      { title: 'Backend Engineer', vacancies: 3, description: 'Node.js, databases, auth, and scalable APIs.' },
      { title: 'Technical Lead Associate', vacancies: 3, description: 'Workshop delivery, problem design, and mentoring.' },
    ],
  },
  {
    name: 'Media and Design',
    slug: 'media-and-design',
    tagline: 'Shape PixelIT’s visual voice across posters, UI, reels, and stage decks.',
    description:
      'Own the creative direction for every campaign—from sleek UI prototypes and brand posters to photography, video edits, and motion graphics.',
    icon: 'Palette',
    skills: ['Figma', 'Photoshop', 'Illustrator', 'Canva', 'Video Editing', 'UI/UX'],
    responsibilities: [
      'Create cohesive event branding, posters, and social media visuals',
      'Design UI mockups in Figma consistent with PixelIT’s design system',
      'Capture and edit event photography, recap reels, and teasers',
    ],
    eligibility: 'Share any sample work, Behance/Dribbble, or Drive link if available.',
    order: 3,
    positions: [
      { title: 'UI/UX & Graphic Designer', vacancies: 4, description: 'Brand visuals, social creatives, and product interfaces.' },
      { title: 'Video & Photography Lead', vacancies: 3, description: 'Event coverage, reels, motion graphics, and editing.' },
    ],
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
    positions: [
      { title: 'Event Coordinator', vacancies: 5, description: 'End-to-end execution of conclaves and workshops.' },
      { title: 'Hospitality & Stage Lead', vacancies: 3, description: 'Speaker care, anchoring, and show-day flow.' },
    ],
  },
  {
    name: 'Marketing and Outreach',
    slug: 'marketing-and-outreach',
    tagline: 'Grow PixelIT’s community, sponsorships, and campus-wide buzz.',
    description:
      'Craft compelling stories, manage social channels, connect with external colleges, and collaborate with partners and sponsors.',
    icon: 'Megaphone',
    skills: ['Copywriting', 'Social Media', 'Public Speaking', 'Sponsorships', 'Community'],
    responsibilities: [
      'Plan launch campaigns and write sharp announcement copy',
      'Build partnerships with student communities and sponsors',
      'Track campaign engagement and boost event participation',
    ],
    eligibility: 'Great for communicators, writers, and community builders.',
    order: 5,
    positions: [
      { title: 'Content & Social Strategist', vacancies: 3, description: 'Copywriting, campaigns, and social growth.' },
      { title: 'Outreach & Sponsorship Associate', vacancies: 3, description: 'Partner relations and inter-college outreach.' },
    ],
  },
  {
    name: 'Operations and Management',
    slug: 'operations-and-management',
    tagline: 'Keep every team aligned, documented, and running like clockwork.',
    description:
      'Anchor PixelIT’s internal backbone—documentation, budgeting, approvals, logistics, member tracking, and cross-team coordination.',
    icon: 'Layers',
    skills: ['Spreadsheets', 'Documentation', 'Project Tracking', 'Leadership', 'Logistics'],
    responsibilities: [
      'Maintain internal docs, approvals, and event budget sheets',
      'Coordinate task timelines across departments',
      'Support procurement, inventory, and post-event reporting',
    ],
    eligibility: 'Ideal for detail-oriented organizers who love smooth execution.',
    order: 6,
    positions: [
      { title: 'Operations Associate', vacancies: 4, description: 'Logistics, documentation, and internal workflows.' },
      { title: 'Finance & Compliance Lead', vacancies: 2, description: 'Budgets, receipts, and institutional approvals.' },
    ],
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
    description: 'Department leads carefully evaluate every submission for curiosity and potential.',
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
    description: 'A friendly conversation or small practical prompt with the department panel.',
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
    description: 'Work alongside our experienced PixelIT seniors, collaborating with a passionate team of developers, designers, planners, and storytellers across different departments.',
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
    title: 'Portfolio Development',
    description: 'Graduate with deployed projects, shipped campaigns, and verifiable club impact.',
    icon: 'Briefcase',
  },
];

const DEFAULT_FAQS = [
  {
    question: 'Who can apply to PixelIT Recruitments?',
    answer:
      'Students from 2nd and 3rd years, department who are passionate about technology, design, event management, marketing, or operations are welcome to apply.',
    category: 'Eligibility',
    order: 1,
  },
  {
    question: 'Can I apply to more than one department?',
    answer:
      'Yes! You can choose a first preferred department and an optional second preferred department in Step 2 of the application form.',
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
      'Visit the Track Status page and verify your identity using either your private tracking token from the confirmation page or a one-time email verification code.',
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

  // Seed Departments & Positions idempotently
  for (const deptData of DEFAULT_DEPARTMENTS) {
    const { positions, ...fields } = deptData;
    let dept = await Department.findOne({ slug: fields.slug });
    if (!dept) {
      dept = await Department.create(fields);
      console.log(`[Seed] Created department: ${dept.name}`);
    }
    for (const pos of positions) {
      await Position.updateOne(
        { department: dept._id, title: pos.title },
        {
          $setOnInsert: {
            department: dept._id,
            title: pos.title,
            description: pos.description,
            vacancies: pos.vacancies,
            isActive: true,
          },
        },
        { upsert: true }
      );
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
