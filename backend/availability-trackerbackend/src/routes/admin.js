import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  listUsers,
  listUserRequirements,
  updateUserProfile,
  listMentors,
  getMentorProfile,
  upsertMentorProfile,
  createUser,
  getAvailabilityForUser,
  getOverlappingSlots,
  getJointAvailability,
  recommendMentors,
  scheduleMeeting,
  listMeetings,
  getAnalytics,
} from "../controllers/adminController.js";

export const adminRoutes = Router();

// All admin routes require authentication and ADMIN role
adminRoutes.use(authenticate, requireRole("ADMIN"));

// ── Users ──────────────────────────────────────────────────────────────────
adminRoutes.get("/users", listUsers);
adminRoutes.get("/user-requirements", listUserRequirements);
adminRoutes.put("/users/:userId/profile", updateUserProfile);
adminRoutes.post("/create-user", createUser);

// ── Mentors ────────────────────────────────────────────────────────────────
adminRoutes.get("/mentors", listMentors);
adminRoutes.get("/mentors/:mentorId/profile", getMentorProfile);
adminRoutes.put("/mentors/:mentorId/profile", upsertMentorProfile);

// ── Availability views ─────────────────────────────────────────────────────
adminRoutes.get("/availability/:userId", getAvailabilityForUser);
adminRoutes.get("/overlap/:userId", getOverlappingSlots);
adminRoutes.get("/joint-availability", getJointAvailability);

// ── AI Recommendations ─────────────────────────────────────────────────────
adminRoutes.post("/recommendations", recommendMentors);

// ── Meetings / Booking ─────────────────────────────────────────────────────
adminRoutes.get("/meetings", listMeetings);
adminRoutes.post("/meetings", scheduleMeeting);

// ── Analytics ──────────────────────────────────────────────────────────────
adminRoutes.get("/analytics", getAnalytics);
