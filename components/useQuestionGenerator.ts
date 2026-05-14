"use client";

/**
 * useQuestionGenerator
 *
 * Fetches 3 interview questions from our API route and manages UI state.
 *
 * The API returns all 3 questions at once as JSON. We then reveal them
 * one by one with a short stagger delay so the UI still feels dynamic
 * rather than dumping everything at once.
 *
 * Per-question regeneration re-calls the API and swaps out only the
 * matching question type, keeping the other two intact.
 */

import { useState, useCallback, useRef } from "react";
import type { Question, GeneratorStatus, QuestionGeneratorState } from "@/types";

interface ApiQuestion {
  type: string;
  text: string;
}

interface UseQuestionGeneratorReturn extends QuestionGeneratorState {
  generate: (jobTitle: string) => Promise<void>;
  regenerateQuestion: (id: string, jobTitle: string) => Promise<void>;
}

/** Stagger delay in ms between each question appearing */
const STAGGER_MS = 180;

export function useQuestionGenerator(): UseQuestionGeneratorReturn {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [status, setStatus] = useState<GeneratorStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState("");

  // Ref so regenerateQuestion always reads current questions without stale closure
  const questionsRef = useRef<Question[]>([]);

  const syncSet = useCallback((updater: (prev: Question[]) => Question[]) => {
    setQuestions((prev) => {
      const next = updater(prev);
      questionsRef.current = next;
      return next;
    });
  }, []);

  // ── Helpers ────────────────────────────────────────────────────

  /** Fetch questions from our API route */
  async function fetchQuestions(jobTitle: string): Promise<ApiQuestion[]> {
    const response = await fetch("/api/generate-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobTitle }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Something went wrong.");
    }

    return data.questions as ApiQuestion[];
  }

  /** Convert API question to internal Question shape */
  function toQuestion(q: ApiQuestion, index: number): Question {
    return {
      id: `q-${index}-${Date.now()}`,
      type: q.type as Question["type"],
      text: q.text,
      isStreaming: false,
    };
  }

  /** Reveal questions one by one with a stagger for visual polish */
  function revealStaggered(apiQuestions: ApiQuestion[]) {
    apiQuestions.forEach((q, i) => {
      setTimeout(() => {
        syncSet((prev) => [...prev, toQuestion(q, i)]);
      }, i * STAGGER_MS);
    });

    // Mark done after the last question has appeared
    setTimeout(() => {
      setStatus("done");
    }, apiQuestions.length * STAGGER_MS);
  }

  // ── Main generate ──────────────────────────────────────────────

  const generate = useCallback(
    async (jobTitle: string) => {
      setError(null);
      syncSet(() => []);
      setSubmittedTitle(jobTitle);
      setStatus("streaming");

      try {
        const apiQuestions = await fetchQuestions(jobTitle);

        if (!apiQuestions || apiQuestions.length === 0) {
          throw new Error("No questions returned. Please try again.");
        }

        revealStaggered(apiQuestions);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An unexpected error occurred.");
        setStatus("error");
      }
    },
    [syncSet]
  );

  // ── Regenerate single question ─────────────────────────────────

  const regenerateQuestion = useCallback(
    async (id: string, jobTitle: string) => {
      const current = questionsRef.current;
      const target = current.find((q) => q.id === id);
      if (!target) return;

      // Show spinner on just this card while fetching
      syncSet((prev) =>
        prev.map((q) => (q.id === id ? { ...q, isStreaming: true, text: "" } : q))
      );

      try {
        const apiQuestions = await fetchQuestions(jobTitle);

        // Find the question with the same type from the new batch
        const match = apiQuestions.find((q) => q.type === target.type);

        if (match) {
          syncSet((prev) =>
            prev.map((q) =>
              q.id === id
                ? { ...q, text: match.text, isStreaming: false }
                : q
            )
          );
        } else {
          // Fallback: restore original state if no match found
          syncSet((prev) =>
            prev.map((q) => (q.id === id ? { ...q, isStreaming: false } : q))
          );
        }
      } catch {
        // Restore on error
        syncSet((prev) =>
          prev.map((q) => (q.id === id ? { ...q, isStreaming: false } : q))
        );
      }
    },
    [syncSet]
  );

  return { questions, status, error, submittedTitle, generate, regenerateQuestion };
}
