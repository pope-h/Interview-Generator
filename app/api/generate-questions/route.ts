/**
 * API Route: POST /api/generate-questions
 *
 * Calls Gemini, collects the full response server-side, parses it into
 * 3 questions, then returns clean JSON to the client.
 *
 * Why not stream token-by-token?
 * Gemini 2.5 Flash chunks tokens in very small pieces that don't align
 * with our "LABEL: question" line format. Trying to parse partial lines
 * mid-stream is unreliable — a label like "SITUATIONAL" can arrive split
 * across 3 separate chunks. Collecting the full response first and then
 * parsing is far more robust, and the latency difference is negligible
 * for a 3-question response (~1-2s total).
 *
 * Request body:  { jobTitle: string }
 * Success:       { questions: Array<{ type, text }> }
 * Error:         { error: string }
 */

import { NextRequest, NextResponse } from "next/server";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const SYSTEM_PROMPT = `You are a senior recruiter and hiring expert with 15 years of experience across global companies.

Generate exactly 3 interview questions for the given job title. Use this EXACT format with no deviations:

BEHAVIOURAL: [question here]
SITUATIONAL: [question here]
SKILL: [question here]

Rules:
- BEHAVIOURAL must reference a past experience ("Tell me about a time...")
- SITUATIONAL must be a hypothetical scenario ("How would you handle...")
- SKILL must probe a technical or domain-specific competency for the role
- Make every question specific and substantive — no generic filler
- Output only the 3 lines above, nothing else`;

const TYPE_MAP: Record<string, string> = {
  BEHAVIOURAL: "Behavioural",
  SITUATIONAL: "Situational",
  SKILL: "Role-specific skill",
};

/** Parse the model's response text into structured question objects */
function parseQuestions(text: string): Array<{ type: string; text: string }> {
  const questions: Array<{ type: string; text: string }> = [];

  // Split on newlines and process each line
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const label = line.slice(0, colonIdx).trim().toUpperCase();
    const questionText = line.slice(colonIdx + 1).trim();
    const type = TYPE_MAP[label];

    if (type && questionText) {
      questions.push({ type, text: questionText });
    }
  }

  return questions;
}

export async function POST(request: NextRequest) {
  // ── 1. Validate input ──────────────────────────────────────────
  let jobTitle: string;

  try {
    const body = await request.json();
    jobTitle = body.jobTitle?.toString().trim();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!jobTitle) {
    return NextResponse.json({ error: "jobTitle is required." }, { status: 400 });
  }

  if (jobTitle.length > 100) {
    return NextResponse.json(
      { error: "jobTitle must be 100 characters or fewer." },
      { status: 400 }
    );
  }

  // ── 2. Check API key ───────────────────────────────────────────
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("[generate-questions] GEMINI_API_KEY is not set.");
    return NextResponse.json(
      { error: "Server configuration error. API key is missing." },
      { status: 500 }
    );
  }

  // ── 3. Call Gemini and return parsed questions ─────────────────
  try {
    const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text: `Job title: ${jobTitle}` }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${body}`);
    }

    const data = await response.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    if (!rawText) {
      throw new Error("Empty response from Gemini API.");
    }

    const questions = parseQuestions(rawText);

    if (questions.length === 0) {
      console.error("[generate-questions] Could not parse response:\n", rawText);
      throw new Error("Could not parse questions from AI response.");
    }

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("[generate-questions] Error:", err);
    return NextResponse.json(
      { error: "Failed to generate questions. Please try again." },
      { status: 500 }
    );
  }
}
