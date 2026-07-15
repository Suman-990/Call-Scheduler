import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

let genAI = null;
if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
} else {
  console.warn("[geminiClient] GEMINI_API_KEY not set — AI recommendations will use rule-based fallback.");
}

/**
 * Send a prompt to Gemini 1.5 Flash and parse the JSON response.
 * @param {string} prompt
 * @returns {Promise<any>} Parsed JSON object from the model response
 */
export async function generateJSON(prompt) {
  if (!genAI) {
    throw new Error("Gemini API key not configured");
  }

  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    generationConfig: {
      responseMimeType: "application/json",
    },
  });

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  try {
    return JSON.parse(text);
  } catch {
    // Sometimes the model wraps JSON in markdown fences
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) return JSON.parse(match[1].trim());
    throw new Error(`Gemini response was not valid JSON: ${text.slice(0, 200)}`);
  }
}

export const isGeminiConfigured = () => !!genAI;
