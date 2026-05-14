"use client";

/**
 * QuestionCard — presentational component for a single interview question.
 *
 * States:
 * - isStreaming: true  → shows a spinner (question is being regenerated)
 * - isStreaming: false → shows full question text with Copy + Regenerate buttons
 *
 * Action buttons fade in on hover (always visible on mobile).
 */

import { useState } from "react";
import type { Question } from "@/types";

interface QuestionCardProps {
  question: Question;
  index: number;       // 0-based, used for CSS stagger delay
  jobTitle: string;
  onRegenerate: (id: string, jobTitle: string) => void;
}

export function QuestionCard({ question, index, jobTitle, onRegenerate }: QuestionCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(question.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API blocked — fail silently
    }
  };

  return (
    <div
      className="question-card"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="question-card-header">
        <div className="question-left">
          <span className="q-number">{index + 1}</span>
          <span className="q-type-badge">{question.type}</span>
        </div>

        {/* Action buttons — hidden while regenerating */}
        {!question.isStreaming && (
          <div className="question-actions">
            <button
              className="action-btn"
              onClick={handleCopy}
              title="Copy question"
              aria-label="Copy question to clipboard"
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <button
              className="action-btn"
              onClick={() => onRegenerate(question.id, jobTitle)}
              title="Regenerate this question"
              aria-label="Regenerate this question"
            >
              <RefreshIcon />
              <span>Regenerate</span>
            </button>
          </div>
        )}
      </div>

      {/* Question text or regenerating spinner */}
      {question.isStreaming ? (
        <div className="q-regenerating">
          <span className="spinner-sm" />
          Regenerating…
        </div>
      ) : (
        <p className="q-text">{question.text}</p>
      )}
    </div>
  );
}

function CopyIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}
