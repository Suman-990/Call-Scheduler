import { prisma } from "../lib/prisma.js";

/**
 * GET /api/meetings
 * - ADMIN: sees all meetings (supports ?from= ?to= filters)
 * - USER: sees only meetings they are the subject of (userId match)
 * - MENTOR: sees only meetings they are a participant in (email match)
 */
export async function listMeetings(req, res, next) {
  try {
    const { from, to } = req.query;
    const role = req.userRole;

    let where = {};

    if (from) where.startTime = { ...where.startTime, gte: new Date(from) };
    if (to) where.endTime = { ...where.endTime, lte: new Date(to) };

    if (role === "USER") {
      where.userId = req.userId;
    } else if (role === "MENTOR") {
      // Mentor sees meetings where their email is a participant
      where.participants = { some: { email: req.userEmail } };
    }
    // ADMIN: no additional filter — sees all

    const meetings = await prisma.meeting.findMany({
      where,
      include: {
        participants: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { startTime: "asc" },
    });
    res.json(meetings);
  } catch (e) {
    next(e);
  }
}

/**
 * DELETE /api/meetings/:id
 * - ADMIN: can delete any meeting
 * - USER: can only delete meetings assigned to them
 * - MENTOR: can only delete meetings they participate in
 */
export async function deleteMeeting(req, res, next) {
  try {
    const { id } = req.params;
    const role = req.userRole;

    // Verify ownership before deleting
    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: { participants: true },
    });
    if (!meeting) return res.status(404).json({ error: "Meeting not found" });

    if (role === "USER" && meeting.userId !== req.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (role === "MENTOR" && !meeting.participants.some(p => p.email === req.userEmail)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.meeting.delete({ where: { id } });
    res.json({ success: true, message: "Meeting cancelled successfully" });
  } catch (e) {
    next(e);
  }
}

