export interface GeneratedItem {
  skill_id: string;
  type: "multiple_choice" | "number_pad";
  question_nl: string;
  correct_answer: string;
  distractors: string[];
  explanation_nl: string;
}

export interface MasteryState {
  status: "not_started" | "practicing" | "mastered";
  correct_streak: number;
  total_attempts: number;
  correct_attempts: number;
  last_practiced_at: Date | null;
  next_review_at: Date | null;
}

export interface SessionPlan {
  items: SessionItem[];
  estimated_minutes: number;
}

export interface SessionItem {
  skill_id: string;
  reason: "current" | "review" | "easy_win";
}
