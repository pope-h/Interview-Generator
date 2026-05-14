/**
 * Gemini Streaming API client
 *
 * Uses Gemini's streamGenerateContent endpoint so we can pipe tokens
 * back to the browser as they arrive, giving a live "typing" effect.
 *
 * Model: gemini-2.5-flash
 * - Fast, high quality, free tier via Google AI Studio.
 * - Supports streaming via server-sent events (SSE).
 *
 * Why streaming matters here:
 * Without streaming: user stares at a spinner for 3-5s, then everything
 * appears at once. With streaming: questions appear word-by-word within
 * ~300ms of submission — feels alive, modern, and intentional.
 */

const GEMINI_STREAM_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent";

/**
 * System prompt — enforces strict output format for reliable parsing.
 *
 * Prompt design:
 * - Persona: senior recruiter anchors the model in practical HR knowledge
 * - Three labelled sections (BEHAVIOURAL / SITUATIONAL / SKILL) act as
 *   delimiters we can split on — much more reliable than trying to parse
 *   numbered lists with regex
 * - Low temperature (0.7) keeps output structured while staying creative
 */
export const SYSTEM_PROMPT = `You are a senior recruiter and hiring expert with 15 years of experience across global companies.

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

/**
 * Calls the Gemini streaming endpoint and returns a ReadableStream
 * of text chunks. The caller is responsible for parsing the stream.
 *
 * Throws on network errors or non-2xx HTTP responses.
 */
export async function streamInterviewQuestions(
  jobTitle: string,
  apiKey: string
): Promise<ReadableStream<Uint8Array>> {
  const response = await fetch(
    `${GEMINI_STREAM_URL}?key=${apiKey}&alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text: `Job title: ${jobTitle}` }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
        },
      }),
    }
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${body}`);
  }

  if (!response.body) {
    throw new Error("No response body received from Gemini API.");
  }

  return response.body;
}

/**
 * Parses a single SSE data line from the Gemini streaming response.
 * Each line looks like: data: {"candidates":[{"content":{"parts":[{"text":"..."}]}}]}
 *
 * Returns the text chunk, or null if the line doesn't contain text content.
 */
export function parseSSEChunk(line: string): string | null {
  if (!line.startsWith("data: ")) return null;

  const jsonStr = line.slice(6).trim();
  if (jsonStr === "[DONE]") return null;

  try {
    const parsed = JSON.parse(jsonStr);
    return parsed?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch {
    // Malformed JSON chunk — skip it
    return null;
  }
}
