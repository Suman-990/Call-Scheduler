import bcrypt from "bcryptjs";
import { DateTime } from "luxon";
import { prisma } from "../lib/prisma.js";
import { getWeekStart } from "../utils/time.js";
import { loadWeeklyAvailability, isAvailableBetween } from "../services/availabilityWeek.js";
import { getRecommendations } from "../services/recommendationService.js";
import { v4 as uuidv4 } from "uuid";
import { isPastTime } from "../utils/time.js";

// ─────────────────────────────────────────────
// User Management
// ─────────────────────────────────────────────

/**
 * GET /api/admin/users
 * List all users with their tags and descriptions.
 */
export async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: {
        id: true,
        name: true,
        email: true,
        timezone: true,
        tags: true,
        description: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    });
    res.json(users);
  } catch (e) {
    next(e);
  }
}

/**
 * GET /api/admin/user-requirements
 * All users with tags, descriptions, and their past booked call types.
 * Gives admin a bird's-eye view before running recommendations.
 */
export async function listUserRequirements(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: {
        id: true,
        name: true,
        email: true,
        tags: true,
        description: true,
        meetingsAsUser: {
          select: { callType: true, startTime: true, title: true },
          orderBy: { startTime: "desc" },
          take: 5,
        },
      },
      orderBy: { name: "asc" },
    });
    res.json(users);
  } catch (e) {
    next(e);
  }
}

/**
 * PUT /api/admin/users/:userId/profile
 * Update a user's tags and description (for matching purposes).
 */
export async function updateUserProfile(req, res, next) {
  try {
    const { userId } = req.params;
    const { tags, description } = req.body;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== "USER") {
      return res.status(404).json({ error: "User not found" });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(Array.isArray(tags) && { tags }),
        ...(typeof description === "string" && { description: description.trim() }),
      },
      select: { id: true, name: true, email: true, tags: true, description: true },
    });
    res.json(updated);
  } catch (e) {
    next(e);
  }
}

// ─────────────────────────────────────────────
// Mentor Management
// ─────────────────────────────────────────────

/**
 * GET /api/admin/mentors
 * List all mentors including their admin-managed profiles.
 */
export async function listMentors(req, res, next) {
  try {
    const mentors = await prisma.user.findMany({
      where: { role: "MENTOR" },
      select: {
        id: true,
        name: true,
        email: true,
        timezone: true,
        tags: true,
        createdAt: true,
        mentorProfile: {
          select: {
            tags: true,
            description: true,
            bufferBefore: true,
            bufferAfter: true,
            minNoticeHours: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });
    res.json(mentors);
  } catch (e) {
    next(e);
  }
}

/**
 * GET /api/admin/mentors/:mentorId/profile
 * Get a mentor's admin-managed profile (tags, description, scheduling policy).
 */
export async function getMentorProfile(req, res, next) {
  try {
    const { mentorId } = req.params;
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      select: {
        id: true,
        name: true,
        email: true,
        mentorProfile: true,
      },
    });
    if (!mentor || mentor.role === "USER") {
      return res.status(404).json({ error: "Mentor not found" });
    }
    res.json({ mentorId: mentor.id, name: mentor.name, email: mentor.email, profile: mentor.mentorProfile });
  } catch (e) {
    next(e);
  }
}

/**
 * PUT /api/admin/mentors/:mentorId/profile
 * Upsert a mentor's admin-managed profile.
 * Body: { tags?: string[], description?: string, bufferBefore?: number, bufferAfter?: number, minNoticeHours?: number }
 */
export async function upsertMentorProfile(req, res, next) {
  try {
    const { mentorId } = req.params;
    const { tags, description, bufferBefore, bufferAfter, minNoticeHours } = req.body;

    const mentor = await prisma.user.findUnique({ where: { id: mentorId } });
    if (!mentor || mentor.role !== "MENTOR") {
      return res.status(404).json({ error: "Mentor not found" });
    }

    const data = {};
    if (Array.isArray(tags)) data.tags = tags;
    if (typeof description === "string") data.description = description.trim();
    if (typeof bufferBefore === "number") data.bufferBefore = bufferBefore;
    if (typeof bufferAfter === "number") data.bufferAfter = bufferAfter;
    if (typeof minNoticeHours === "number") data.minNoticeHours = minNoticeHours;

    const profile = await prisma.mentorProfile.upsert({
      where: { mentorId },
      create: { id: uuidv4(), mentorId, ...data },
      update: data,
    });
    res.json(profile);
  } catch (e) {
    next(e);
  }
}

/**
 * POST /api/admin/create-user
 * Admin creates a new user or mentor account.
 */
export async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    if (!role || !["USER", "MENTOR"].includes(role)) {
      return res.status(400).json({ error: "Role must be USER or MENTOR" });
    }
    const existing = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const displayName = name?.trim() || email.trim().split("@")[0] || "User";
    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: displayName,
        email: email.trim().toLowerCase(),
        password: hashed,
        role,
        timezone: "UTC",
      },
      select: { id: true, name: true, email: true, role: true, timezone: true, createdAt: true },
    });
    res.status(201).json(user);
  } catch (e) {
    next(e);
  }
}

// ─────────────────────────────────────────────
// Availability Views (Admin can view anyone)
// ─────────────────────────────────────────────

/**
 * GET /api/admin/availability/:userId
 * View any user or mentor's weekly availability.
 */
export async function getAvailabilityForUser(req, res, next) {
  try {
    const { userId } = req.params;
    const { weekStart } = req.query;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const owner =
      user.role === "MENTOR"
        ? { userId: null, mentorId: userId, role: "MENTOR" }
        : { userId, mentorId: null, role: "USER" };

    const weekStartDate = weekStart ? new Date(weekStart) : getWeekStart(new Date());
    weekStartDate.setUTCHours(0, 0, 0, 0);

    const result = await loadWeeklyAvailability(owner, weekStartDate);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

/**
 * GET /api/admin/overlap/:userId
 * Check if a user/mentor is available in a given time range.
 */
export async function getOverlappingSlots(req, res, next) {
  try {
    const { userId } = req.params;
    const { startTime, endTime } = req.query;
    if (!startTime || !endTime) {
      return res.status(400).json({ error: "startTime and endTime required" });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const owner =
      user.role === "MENTOR"
        ? { userId: null, mentorId: userId, role: "MENTOR" }
        : { userId, mentorId: null, role: "USER" };

    const available = await isAvailableBetween(owner, startTime, endTime);
    res.json({ available, userId, startTime, endTime });
  } catch (e) {
    next(e);
  }
}

/**
 * GET /api/admin/joint-availability?userId=X&mentorId=Y&weekStart=Z
 * Returns a 7-day × 9am-5pm grid showing where both user and mentor are free.
 * Each slot: { day: 0-6, hour: 9-16, date: 'YYYY-MM-DD', userFree, mentorFree, both }
 */
export async function getJointAvailability(req, res, next) {
  try {
    const { userId, mentorId, weekStart } = req.query;
    if (!userId || !mentorId) {
      return res.status(400).json({ error: "userId and mentorId are required" });
    }

    // Validate both exist
    const [userRow, mentorRow] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true } }),
      prisma.user.findUnique({ where: { id: mentorId }, select: { id: true, name: true, role: true } }),
    ]);
    if (!userRow || userRow.role !== "USER") return res.status(404).json({ error: "User not found" });
    if (!mentorRow || mentorRow.role !== "MENTOR") return res.status(404).json({ error: "Mentor not found" });

    const userOwner   = { userId, mentorId: null, role: "USER" };
    const mentorOwner = { userId: null, mentorId, role: "MENTOR" };

    const [userAvail, mentorAvail] = await Promise.all([
      loadWeeklyAvailability(userOwner, weekStart),
      loadWeeklyAvailability(mentorOwner, weekStart),
    ]);

    // Build a Set of available slot keys for each
    const HOURS = [9, 10, 11, 12, 13, 14, 15, 16]; // 9am-5pm (last slot 4pm-5pm)

    function buildSlotSet(avail) {
      const set = new Set();
      for (const [dateStr, slots] of Object.entries(avail.availability)) {
        for (const slot of slots) {
          const hour = new Date(slot.startTime).getUTCHours();
          if (HOURS.includes(hour)) {
            set.add(`${dateStr}|${hour}`);
          }
        }
      }
      return set;
    }

    const userSlots   = buildSlotSet(userAvail);
    const mentorSlots = buildSlotSet(mentorAvail);

    // Build 7-day × 8-hour grid
    const dates = userAvail.dates; // ['YYYY-MM-DD', ...] Mon-Sun
    const grid  = [];

    for (let day = 0; day < 7; day++) {
      const dateStr = dates[day];
      for (const hour of HOURS) {
        const key        = `${dateStr}|${hour}`;
        const userFree   = userSlots.has(key);
        const mentorFree = mentorSlots.has(key);
        grid.push({
          day,
          hour,
          date: dateStr,
          userFree,
          mentorFree,
          both: userFree && mentorFree,
        });
      }
    }

    res.json({
      weekStart: userAvail.weekStart,
      dates,
      userName:   userRow.name,
      mentorName: mentorRow.name,
      grid,
    });
  } catch (e) {
    next(e);
  }
}

// ─────────────────────────────────────────────
// AI Recommendations
// ─────────────────────────────────────────────

/**
 * POST /api/admin/recommendations
 * Get AI-ranked mentor recommendations for a user and call type.
 * Body: { userId, callType, daysAhead? }
 */
export async function recommendMentors(req, res, next) {
  try {
    const { userId, callType, daysAhead = 14 } = req.body;

    if (!userId) return res.status(400).json({ error: "userId is required" });
    if (!callType) return res.status(400).json({ error: "callType is required" });

    const validCallTypes = ["RESUME_REVAMP", "JOB_MARKET_GUIDANCE", "MOCK_INTERVIEW"];
    if (!validCallTypes.includes(callType)) {
      return res.status(400).json({
        error: `callType must be one of: ${validCallTypes.join(", ")}`,
      });
    }

    const recommendations = await getRecommendations({ userId, callType, daysAhead });
    res.json({ callType, userId, recommendations });
  } catch (e) {
    next(e);
  }
}

// ─────────────────────────────────────────────
// Meeting / Booking (Admin books for a user)
// ─────────────────────────────────────────────

const VALID_CALL_TYPES = ["RESUME_REVAMP", "JOB_MARKET_GUIDANCE", "MOCK_INTERVIEW"];

/**
 * POST /api/admin/meetings
 * Book a mentoring session. Admin selects a user, mentor, call type, and time slot.
 * Body: { title, userId?, callType?, startTime, endTime, date?, timezone?, participantEmails?, notes? }
 */
export async function scheduleMeeting(req, res, next) {
  try {
    const adminId = req.userId;
    const { title, userId, callType, startTime, endTime, date, timezone, participantEmails, notes } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ error: "title is required" });
    }
    if (callType && !VALID_CALL_TYPES.includes(callType)) {
      return res.status(400).json({ error: `callType must be one of: ${VALID_CALL_TYPES.join(", ")}` });
    }

    // Parse start/end times (supports both ISO strings and date+time+timezone format)
    let start, end;
    let requestTimezone = "UTC";

    if (
      date &&
      timezone &&
      typeof startTime === "string" &&
      typeof endTime === "string" &&
      /^\d{2}:\d{2}$/.test(startTime) &&
      /^\d{2}:\d{2}$/.test(endTime)
    ) {
      const startDt = DateTime.fromFormat(`${date} ${startTime}`, "dd-MM-yyyy HH:mm", { zone: timezone });
      const endDt = DateTime.fromFormat(`${date} ${endTime}`, "dd-MM-yyyy HH:mm", { zone: timezone });
      if (!startDt.isValid || !endDt.isValid) {
        return res.status(400).json({ error: "Invalid date or time. Use dd-MM-yyyy and HH:mm." });
      }
      start = startDt.toJSDate();
      end = endDt.toJSDate();
      requestTimezone = timezone;
    } else if (startTime && endTime) {
      start = new Date(startTime);
      end = new Date(endTime);
    } else {
      return res.status(400).json({ error: "startTime and endTime are required." });
    }

    if (start >= end) return res.status(400).json({ error: "endTime must be after startTime" });
    if (isPastTime(start)) return res.status(400).json({ error: "Cannot schedule a meeting in the past" });

    // Validate userId if provided
    if (userId) {
      const targetUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!targetUser || targetUser.role !== "USER") {
        return res.status(400).json({ error: "userId must refer to a valid USER" });
      }
    }

    const emails = Array.isArray(participantEmails)
      ? participantEmails.map((e) => (typeof e === "string" ? e.trim() : "")).filter(Boolean)
      : [];

    const meeting = await prisma.meeting.create({
      data: {
        id: uuidv4(),
        adminId,
        userId: userId ?? null,
        title: title.trim(),
        callType: callType ?? null,
        startTime: start,
        endTime: end,
        notes: notes?.trim() ?? null,
      },
    });

    if (emails.length > 0) {
      await prisma.meetingParticipant.createMany({
        data: emails.map((email) => ({ id: uuidv4(), meetingId: meeting.id, email })),
        skipDuplicates: true,
      });
    }

    const withParticipants = await prisma.meeting.findUnique({
      where: { id: meeting.id },
      include: {
        participants: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    res.status(201).json(withParticipants);
  } catch (e) {
    next(e);
  }
}

/**
 * GET /api/admin/meetings
 * List all meetings with participants and user info.
 */
export async function listMeetings(req, res, next) {
  try {
    const meetings = await prisma.meeting.findMany({
      include: {
        participants: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { startTime: "desc" },
    });
    res.json(meetings);
  } catch (e) {
    next(e);
  }
}

// ─────────────────────────────────────────────
// Analytics Dashboard
// ─────────────────────────────────────────────

/**
 * GET /api/admin/analytics
 * High-level platform statistics for the admin dashboard.
 */
export async function getAnalytics(req, res, next) {
  try {
    const [totalUsers, totalMentors, meetings] = await Promise.all([
      prisma.user.count({ where: { role: "USER" } }),
      prisma.user.count({ where: { role: "MENTOR" } }),
      prisma.meeting.findMany({
        select: {
          callType: true,
          participants: { select: { email: true } },
        },
      }),
    ]);

    const meetingsByType = { RESUME_REVAMP: 0, JOB_MARKET_GUIDANCE: 0, MOCK_INTERVIEW: 0, UNSPECIFIED: 0 };
    const mentorBookingCount = {};

    for (const m of meetings) {
      const key = m.callType ?? "UNSPECIFIED";
      meetingsByType[key] = (meetingsByType[key] ?? 0) + 1;

      for (const p of m.participants) {
        mentorBookingCount[p.email] = (mentorBookingCount[p.email] ?? 0) + 1;
      }
    }

    // Get top 5 mentors by booking count
    const mentorEmails = Object.entries(mentorBookingCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([email]) => email);

    const topMentorUsers = mentorEmails.length
      ? await prisma.user.findMany({
          where: { email: { in: mentorEmails }, role: "MENTOR" },
          select: { name: true, email: true },
        })
      : [];

    const topMentors = topMentorUsers.map((u) => ({
      name: u.name,
      email: u.email,
      meetingCount: mentorBookingCount[u.email] ?? 0,
    }));

    res.json({
      totalUsers,
      totalMentors,
      totalMeetings: meetings.length,
      meetingsByType,
      topMentors,
    });
  } catch (e) {
    next(e);
  }
}
