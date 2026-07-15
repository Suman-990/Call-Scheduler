import { prisma } from "../lib/prisma.js";
import { generateJSON, isGeminiConfigured } from "../utils/geminiClient.js";
import { computeBookableSlots } from "./bookingSlots.js";

/**
 * Call type → matching criteria description for the LLM prompt.
 */
const CALL_TYPE_CRITERIA = {
  RESUME_REVAMP: {
    label: "Resume Revamp",
    description:
      "The ideal mentor should have a strong background at big tech companies (FAANG, top product companies), " +
      "be a senior engineer or above, and have experience reviewing resumes or conducting hiring loops. " +
      "Tags to prioritize: big-tech, big-company, senior-dev, hiring, public-company.",
  },
  JOB_MARKET_GUIDANCE: {
    label: "Job Market Guidance",
    description:
      "The ideal mentor should excel at communication, career coaching, and navigating the job market. " +
      "They may be from a non-tech background (recruiters, career coaches) or tech mentors known for " +
      "mentorship and soft skills. Tags to prioritize: good-communication, job-market, non-tech, career-coach.",
  },
  MOCK_INTERVIEW: {
    label: "Mock Interview",
    description:
      "The ideal mentor should be from the same technical domain as the user (frontend, backend, data, etc.) " +
      "and ideally from a top company. They should be able to run realistic coding or system-design interviews. " +
      "Prioritize domain overlap between user tags and mentor tags.",
  },
};

/**
 * Rule-based fallback scoring when Gemini is not configured.
 * Returns a score 0-10 based on tag intersection relevant to call type.
 */
function ruleBasedScore(callType, userTags, mentor) {
  const mentorTags = mentor.mentorProfile?.tags ?? [];

  // Priority tag sets per call type
  const priorityTags = {
    RESUME_REVAMP: ["big-tech", "big-company", "senior-dev", "hiring", "public-company"],
    JOB_MARKET_GUIDANCE: ["good-communication", "job-market", "non-tech", "career-coach"],
    MOCK_INTERVIEW: [...userTags], // domain overlap
  };

  const relevant = priorityTags[callType] ?? [];
  if (!relevant.length) return 5;

  const matches = mentorTags.filter((t) => relevant.includes(t)).length;
  return Math.min(10, Math.round((matches / Math.max(relevant.length, 1)) * 10));
}

/**
 * Build a rich LLM prompt for mentor ranking.
 */
function buildPrompt(callType, user, mentors) {
  const criteria = CALL_TYPE_CRITERIA[callType];

  const mentorList = mentors.map((m) => ({
    mentorId: m.id,
    name: m.name,
    tags: m.mentorProfile?.tags ?? [],
    description: m.mentorProfile?.description ?? "No description available.",
  }));

  const userContext = {
    name: user.name,
    tags: user.tags ?? [],
    description: user.description ?? "No description provided.",
  };

  return `
You are a mentor-matching engine for Mentorque, a professional mentoring platform.

## Session Type: ${criteria.label}
${criteria.description}

## User Profile
${JSON.stringify(userContext, null, 2)}

## Available Mentors
${JSON.stringify(mentorList, null, 2)}

## Task
Rank ALL mentors by suitability for this specific session type and user profile.
Return a JSON object with this exact structure:
{
  "recommendations": [
    {
      "mentorId": "<uuid>",
      "score": <integer 0-10>,
      "reason": "<1-2 sentence explanation tailored to this user and session type>"
    }
  ]
}

Rules:
- Include ALL ${mentors.length} mentors in the ranked list (best match first)
- Score must be an integer 0-10
- Reason must be specific (mention actual tags/background, not generic phrases)
- Return ONLY valid JSON, no markdown, no extra text
`.trim();
}

/**
 * Get AI-powered mentor recommendations for a user and call type.
 *
 * @param {object} params
 * @param {string} params.userId
 * @param {'RESUME_REVAMP'|'JOB_MARKET_GUIDANCE'|'MOCK_INTERVIEW'} params.callType
 * @param {number} [params.daysAhead=14]
 * @returns {Promise<Array>} Ranked recommendations with availability
 */
export async function getRecommendations({ userId, callType, daysAhead = 14 }) {
  // 1. Fetch user profile
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, tags: true, description: true },
  });
  if (!user) throw new Error(`User ${userId} not found`);

  // 2. Fetch all mentors with their profiles
  const mentors = await prisma.user.findMany({
    where: { role: "MENTOR" },
    select: {
      id: true,
      name: true,
      email: true,
      tags: true,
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

  if (!mentors.length) return [];

  // 3. Get AI rankings (or fall back to rule-based)
  let ranked;
  if (isGeminiConfigured()) {
    try {
      const prompt = buildPrompt(callType, user, mentors);
      const aiResult = await generateJSON(prompt);
      ranked = aiResult.recommendations ?? [];
    } catch (err) {
      console.error("[recommendationService] Gemini call failed, using rule-based fallback:", err.message);
      ranked = mentors.map((m) => ({
        mentorId: m.id,
        score: ruleBasedScore(callType, user.tags, m),
        reason: `Matched based on tag overlap for ${CALL_TYPE_CRITERIA[callType].label}.`,
      }));
    }
  } else {
    ranked = mentors.map((m) => ({
      mentorId: m.id,
      score: ruleBasedScore(callType, user.tags, m),
      reason: `Matched based on tag overlap for ${CALL_TYPE_CRITERIA[callType].label}.`,
    }));
  }

  // Sort by score descending
  ranked.sort((a, b) => b.score - a.score);

  // 4. Enrich each recommendation with mentor details + next available slots
  const mentorMap = new Map(mentors.map((m) => [m.id, m]));

  const enriched = await Promise.all(
    ranked.map(async ({ mentorId, score, reason }) => {
      const mentor = mentorMap.get(mentorId);
      if (!mentor) return null;

      // Get next 3 available slots for a 60-min session
      let nextAvailableSlots = [];
      try {
        const slots = await computeBookableSlots({
          mentorEmails: [mentor.email],
          durationMinutes: 60,
          daysAhead,
        });
        nextAvailableSlots = slots.slice(0, 3).map((s) => s.startTime);
      } catch {
        nextAvailableSlots = [];
      }

      return {
        mentorId: mentor.id,
        name: mentor.name,
        email: mentor.email,
        score,
        reason,
        tags: mentor.mentorProfile?.tags ?? [],
        description: mentor.mentorProfile?.description ?? null,
        nextAvailableSlots,
        hasAvailability: nextAvailableSlots.length > 0,
        schedulingPolicy: mentor.mentorProfile
          ? {
              bufferBefore: mentor.mentorProfile.bufferBefore,
              bufferAfter: mentor.mentorProfile.bufferAfter,
              minNoticeHours: mentor.mentorProfile.minNoticeHours,
            }
          : null,
      };
    })
  );

  return enriched.filter(Boolean);
}
