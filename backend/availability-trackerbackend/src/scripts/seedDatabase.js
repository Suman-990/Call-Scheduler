/**
 * seedDatabase.js
 *
 * Populates the database with:
 *  - 1 Admin
 *  - 5 Mentors (with MentorProfile: tags + descriptions + scheduling policies)
 *  - 10 Users (with tags + descriptions)
 *  - Weekly availability templates for all 16 accounts
 *
 * Usage:
 *   node src/scripts/seedDatabase.js
 *
 * WARNING: Clears existing Users, MentorProfiles, Meetings before seeding.
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────
// Seed Data Definitions
// ─────────────────────────────────────────────

const ADMIN = {
  name: process.env.ADMIN_NAME || "Platform Admin",
  email: process.env.ADMIN_EMAIL || "admin@mentorque.com",
  password: process.env.ADMIN_PASSWORD || "Admin@1234",
  role: "ADMIN",
  timezone: "Asia/Kolkata",
  tags: [],
  description: null,
};

const MENTORS = [
  {
    name: "Priya Sharma",
    email: "priya.sharma@mentorque.com",
    password: "Mentor@1234",
    timezone: "Asia/Kolkata",
    tags: ["tech", "backend"],
    description: "Senior SWE at Google India with 8+ years in distributed systems.",
    profile: {
      tags: ["big-tech", "backend", "senior-dev", "india", "hiring"],
      description:
        "Senior Software Engineer at Google India with 8 years of experience in distributed systems and backend infrastructure. Has conducted 200+ interviews at Google. Ideal for resume reviews and mock interviews for backend roles.",
      bufferBefore: 0,
      bufferAfter: 15,
      minNoticeHours: 24,
    },
    // dayOfWeek (0=Mon..6=Sun), hours
    availabilitySlots: [
      { dayOfWeek: 0, hours: [9, 10, 11, 14, 15] },
      { dayOfWeek: 1, hours: [9, 10, 11, 14, 15] },
      { dayOfWeek: 2, hours: [10, 11, 15, 16] },
      { dayOfWeek: 3, hours: [9, 10, 14, 15, 16] },
      { dayOfWeek: 4, hours: [9, 10, 11] },
    ],
  },
  {
    name: "Arjun Mehta",
    email: "arjun.mehta@mentorque.com",
    password: "Mentor@1234",
    timezone: "Asia/Kolkata",
    tags: ["tech", "frontend"],
    description: "Staff Engineer at Microsoft India, known for excellent communication and career coaching.",
    profile: {
      tags: ["big-company", "frontend", "good-communication", "india", "career-coach"],
      description:
        "Staff Frontend Engineer at Microsoft India with 10+ years of experience. Known for exceptional mentorship and communication skills. Has coached 50+ engineers through career transitions. Best suited for Job Market Guidance and Resume Revamp sessions.",
      bufferBefore: 10,
      bufferAfter: 10,
      minNoticeHours: 12,
    },
    availabilitySlots: [
      { dayOfWeek: 0, hours: [8, 9, 17, 18] },
      { dayOfWeek: 1, hours: [8, 9, 17, 18] },
      { dayOfWeek: 2, hours: [8, 9, 17, 18] },
      { dayOfWeek: 3, hours: [8, 9] },
      { dayOfWeek: 5, hours: [10, 11, 12] },
    ],
  },
  {
    name: "Sarah O'Brien",
    email: "sarah.obrien@mentorque.com",
    password: "Mentor@1234",
    timezone: "Europe/Dublin",
    tags: ["tech", "fullstack"],
    description: "Engineering Manager at Meta Dublin. Strong in system design and career growth.",
    profile: {
      tags: ["big-tech", "fullstack", "ireland", "senior-dev", "system-design"],
      description:
        "Engineering Manager at Meta Dublin (formerly Facebook) with 12 years in full-stack development. Expertise in system design, leadership, and European tech market. Great for mock interviews targeting senior/staff roles and resume reviews for Irish/UK market.",
      bufferBefore: 15,
      bufferAfter: 15,
      minNoticeHours: 48,
    },
    availabilitySlots: [
      { dayOfWeek: 1, hours: [14, 15, 16] },
      { dayOfWeek: 2, hours: [14, 15, 16] },
      { dayOfWeek: 3, hours: [13, 14, 15] },
      { dayOfWeek: 4, hours: [14, 15] },
    ],
  },
  {
    name: "Rahul Gupta",
    email: "rahul.gupta@mentorque.com",
    password: "Mentor@1234",
    timezone: "Asia/Kolkata",
    tags: ["non-tech", "career-coach"],
    description: "LinkedIn Recruiter turned career coach. Expert in job market navigation and salary negotiation.",
    profile: {
      tags: ["non-tech", "good-communication", "job-market", "india", "career-coach", "recruiter"],
      description:
        "Former Senior Technical Recruiter at LinkedIn (5 years), now an independent career coach. Specializes in resume optimization, LinkedIn profile building, salary negotiation, and navigating the Indian tech job market. The go-to mentor for Job Market Guidance sessions.",
      bufferBefore: 0,
      bufferAfter: 0,
      minNoticeHours: 6,
    },
    availabilitySlots: [
      { dayOfWeek: 0, hours: [10, 11, 12, 13, 16, 17] },
      { dayOfWeek: 1, hours: [10, 11, 12, 13, 16, 17] },
      { dayOfWeek: 2, hours: [10, 11, 12, 16, 17] },
      { dayOfWeek: 3, hours: [10, 11, 12, 16, 17] },
      { dayOfWeek: 4, hours: [10, 11, 12] },
      { dayOfWeek: 5, hours: [11, 12, 13] },
    ],
  },
  {
    name: "Aoife Murphy",
    email: "aoife.murphy@mentorque.com",
    password: "Mentor@1234",
    timezone: "Europe/Dublin",
    tags: ["tech", "data"],
    description: "Senior Data Scientist at Accenture Ireland. Ex-Amazon. Strong in ML and data engineering.",
    profile: {
      tags: ["big-company", "data", "senior-dev", "ireland", "machine-learning", "public-company"],
      description:
        "Senior Data Scientist at Accenture Ireland (previously 4 years at Amazon AWS). Expert in machine learning, data engineering, and cloud platforms. Ideal for mock interviews targeting data science/ML roles and resume reviews for data-focused positions.",
      bufferBefore: 0,
      bufferAfter: 30,
      minNoticeHours: 24,
    },
    availabilitySlots: [
      { dayOfWeek: 0, hours: [15, 16, 17] },
      { dayOfWeek: 2, hours: [15, 16, 17] },
      { dayOfWeek: 4, hours: [15, 16, 17] },
      { dayOfWeek: 5, hours: [10, 11, 12, 13] },
    ],
  },
];

const USERS = [
  {
    name: "Aditya Kumar",
    email: "aditya.kumar@example.com",
    tags: ["tech", "backend", "fresher"],
    description: "CS graduate from NIT targeting backend SWE roles at product companies. Proficient in Java and Spring Boot.",
  },
  {
    name: "Sneha Patel",
    email: "sneha.patel@example.com",
    tags: ["tech", "frontend", "mid-level"],
    description: "2 years React/TypeScript experience at a startup. Looking to move into a MAANG company.",
  },
  {
    name: "Vikram Singh",
    email: "vikram.singh@example.com",
    tags: ["tech", "fullstack", "mid-level"],
    description: "Full-stack developer with Node.js and React. Wants guidance on transitioning to a product manager role.",
  },
  {
    name: "Meera Nair",
    email: "meera.nair@example.com",
    tags: ["non-tech", "good-communication", "fresher"],
    description: "MBA graduate from IIM looking to break into the tech industry in a business/product role.",
  },
  {
    name: "Rohan Desai",
    email: "rohan.desai@example.com",
    tags: ["tech", "data", "fresher"],
    description: "Data science fresher with strong Python/Pandas skills. Targeting ML engineer roles at top companies.",
  },
  {
    name: "Kavya Reddy",
    email: "kavya.reddy@example.com",
    tags: ["tech", "backend", "senior"],
    description: "7 years backend engineering experience at a unicorn startup. Ready to target Staff Engineer roles.",
  },
  {
    name: "Aryan Kapoor",
    email: "aryan.kapoor@example.com",
    tags: ["tech", "frontend", "fresher"],
    description: "Bootcamp graduate with 6 months React experience. Looking for first full-time frontend role.",
  },
  {
    name: "Priyanka Das",
    email: "priyanka.das@example.com",
    tags: ["tech", "data", "mid-level"],
    description: "3 years data analyst experience. Upskilling in ML and cloud. Wants to move into data engineering.",
  },
  {
    name: "Siddharth Joshi",
    email: "siddharth.joshi@example.com",
    tags: ["tech", "fullstack", "fresher"],
    description: "Recent CS graduate building MERN stack projects. Needs help with resume and interview prep.",
  },
  {
    name: "Ananya Bose",
    email: "ananya.bose@example.com",
    tags: ["non-tech", "good-communication", "mid-level"],
    description: "Content strategist at a tech firm exploring a transition into product management or UX research.",
  },
];

// ─────────────────────────────────────────────
// Availability Template Builder
// ─────────────────────────────────────────────

function buildTemplate(slots) {
  return slots.flatMap(({ dayOfWeek, hours }) =>
    hours.map((hour) => ({ dayOfWeek, hour }))
  );
}

const DEFAULT_USER_SLOTS = [
  { dayOfWeek: 0, hours: [19, 20] },
  { dayOfWeek: 1, hours: [19, 20] },
  { dayOfWeek: 2, hours: [19, 20] },
  { dayOfWeek: 3, hours: [19, 20] },
  { dayOfWeek: 4, hours: [19, 20] },
  { dayOfWeek: 5, hours: [10, 11, 14, 15] },
  { dayOfWeek: 6, hours: [10, 11, 14, 15] },
];

async function upsertAvailabilityTemplate(userId, mentorId, role, slots) {
  const data = { role, slots };
  if (role === "MENTOR") {
    await prisma.availabilityTemplate.upsert({
      where: { mentorId },
      create: { id: uuidv4(), userId: null, mentorId, ...data },
      update: { slots },
    });
  } else {
    await prisma.availabilityTemplate.upsert({
      where: { userId },
      create: { id: uuidv4(), userId, mentorId: null, ...data },
      update: { slots },
    });
  }
}

// ─────────────────────────────────────────────
// Main Seed Function
// ─────────────────────────────────────────────

async function main() {
  console.log("🌱 Starting database seed...\n");

  // Clear existing data (order matters for FK constraints)
  await prisma.meetingParticipant.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.availabilityException.deleteMany();
  await prisma.availabilityWeekMeta.deleteMany();
  await prisma.availabilityTemplate.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.mentorProfile.deleteMany();
  await prisma.user.deleteMany();
  console.log("✅ Cleared existing data\n");

  // ── 1. Create Admin ──────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash(ADMIN.password, 12);
  const admin = await prisma.user.create({
    data: {
      id: uuidv4(),
      name: ADMIN.name,
      email: ADMIN.email,
      password: adminPassword,
      role: "ADMIN",
      timezone: ADMIN.timezone,
      tags: [],
      description: null,
    },
  });
  console.log(`✅ Created Admin: ${admin.name} <${admin.email}>`);
  console.log(`   Password: ${ADMIN.password}\n`);

  // ── 2. Create Mentors ────────────────────────────────────────────────────
  console.log("Creating Mentors...");
  for (const mentorData of MENTORS) {
    const hashed = await bcrypt.hash(mentorData.password, 12);
    const mentor = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: mentorData.name,
        email: mentorData.email,
        password: hashed,
        role: "MENTOR",
        timezone: mentorData.timezone,
        tags: mentorData.tags,
        description: mentorData.description,
      },
    });

    // Create MentorProfile (admin-managed)
    await prisma.mentorProfile.create({
      data: {
        id: uuidv4(),
        mentorId: mentor.id,
        ...mentorData.profile,
      },
    });

    // Create availability template
    const slots = buildTemplate(mentorData.availabilitySlots);
    await upsertAvailabilityTemplate(null, mentor.id, "MENTOR", slots);

    console.log(`  ✅ ${mentor.name} <${mentor.email}> — ${slots.length} weekly slots`);
  }

  // ── 3. Create Users ──────────────────────────────────────────────────────
  console.log("\nCreating Users...");
  const defaultPassword = await bcrypt.hash("User@1234", 12);
  const userSlots = buildTemplate(DEFAULT_USER_SLOTS);

  for (const userData of USERS) {
    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: userData.name,
        email: userData.email,
        password: defaultPassword,
        role: "USER",
        timezone: "Asia/Kolkata",
        tags: userData.tags,
        description: userData.description,
      },
    });

    await upsertAvailabilityTemplate(user.id, null, "USER", userSlots);
    console.log(`  ✅ ${user.name} <${user.email}>`);
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log("\n" + "─".repeat(60));
  console.log("🎉 Seed complete!\n");
  console.log("📊 Summary:");
  console.log(`   Admins:  1  (${ADMIN.email} / ${ADMIN.password})`);
  console.log(`   Mentors: ${MENTORS.length}  (password: Mentor@1234)`);
  console.log(`   Users:   ${USERS.length} (password: User@1234)`);
  console.log("\n🔐 Login credentials:");
  console.log("   Admin:   admin@mentorque.com / Admin@1234");
  MENTORS.forEach((m) => console.log(`   Mentor:  ${m.email} / Mentor@1234`));
  USERS.forEach((u) => console.log(`   User:    ${u.email} / User@1234`));
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
