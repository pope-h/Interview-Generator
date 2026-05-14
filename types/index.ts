// Shared TypeScript types

/** A single generated interview question */
export interface Question {
  id: string;
  type: "Behavioural" | "Situational" | "Role-specific skill";
  text: string;
  /** True while this specific question is being regenerated */
  isStreaming: boolean;
}

/** States the generator can be in */
export type GeneratorStatus = "idle" | "streaming" | "done" | "error";

/** State managed by useQuestionGenerator */
export interface QuestionGeneratorState {
  questions: Question[];
  status: GeneratorStatus;
  error: string | null;
  submittedTitle: string;
}
