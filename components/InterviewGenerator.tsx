"use client";

/**
 * InterviewGenerator — main UI component
 *
 * Features:
 * - Suggestion chips for instant demos (no typing required)
 * - Live streaming questions with per-question typing effect
 * - Copy + Regenerate per question
 * - Graceful error state with retry
 * - Results summary with role pill
 */

import { useState, KeyboardEvent, useRef, useEffect } from "react";
import { useQuestionGenerator } from "./useQuestionGenerator";
import { QuestionCard } from "./QuestionCard";

/** Suggestion chips — shown in empty state to reduce friction */
const SUGGESTIONS = [
  "Customer Success Manager",
  "Product Manager",
  "Software Engineer",
  "Data Analyst",
  "UX Designer",
  "Sales Development Rep",
];

export function InterviewGenerator() {
  const [jobTitle, setJobTitle] = useState("");
  const { questions, status, error, submittedTitle, generate, regenerateQuestion } =
    useQuestionGenerator();

  const resultsRef = useRef<HTMLDivElement>(null);

  const handleSubmit = () => {
    const trimmed = jobTitle.trim();
    if (!trimmed || status === "streaming") return;
    generate(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSubmit();
  };

  const handleSuggestion = (suggestion: string) => {
    setJobTitle(suggestion);
    generate(suggestion);
  };

  // Smoothly scroll results into view when streaming begins
  useEffect(() => {
    if (status === "streaming" && resultsRef.current) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 150);
    }
  }, [status]);

  const isStreaming = status === "streaming";
  const showResults = questions.length > 0;
  const showSuggestions = status === "idle" || status === "error";

  return (
    <>
      {/* ── Hero ─────────────────────────────────────── */}
      <div className="hero">
        <div className="badge">
          <span className="badge-dot" />
          AI-powered · Live streaming
        </div>
        <h1>
          Generate interview questions<br />
          for <em>any</em> role
        </h1>
        <p>
          Enter a job title and get three targeted questions — behavioural,
          situational, and skill-based — tailored to that exact role.
        </p>
      </div>

      {/* ── Input card ───────────────────────────────── */}
      <div className="input-card">
        <label className="field-label" htmlFor="job-title">
          Job title
        </label>

        <div className="input-row">
          <input
            id="job-title"
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Customer Success Manager"
            disabled={isStreaming}
            maxLength={100}
            autoComplete="off"
            autoFocus
          />
          <button
            onClick={handleSubmit}
            disabled={isStreaming || !jobTitle.trim()}
            className="generate-btn"
          >
            {isStreaming ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                Generating…
              </>
            ) : (
              "Generate questions"
            )}
          </button>
        </div>

        {/* Suggestion chips — visible in idle/error state */}
        {showSuggestions && (
          <div className="suggestions">
            <span className="suggestions-label">Try:</span>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  className="chip"
                  onClick={() => handleSuggestion(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {status === "error" && error && (
          <div className="status-bar status-error" role="alert">
            <ErrorIcon />
            {error}
          </div>
        )}

        {/* Results */}
        {showResults && (
          <section
            ref={resultsRef}
            className="results"
            aria-label="Generated interview questions"
            aria-live="polite"
          >
            <div className="results-meta">
              <div className="results-left">
                <span className="results-count">
                  {status === "done"
                    ? `${questions.length} questions generated`
                    : "Generating…"}
                </span>
                {status === "done" && (
                  <span className="done-dot" aria-hidden="true" />
                )}
              </div>
              <span className="role-pill">{submittedTitle}</span>
            </div>

            <div className="questions-list">
              {questions.map((q, i) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={i}
                  jobTitle={submittedTitle}
                  onRegenerate={regenerateQuestion}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function ErrorIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
