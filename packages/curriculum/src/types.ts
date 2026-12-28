export interface Subject {
  id: string;
  name_nl: string;
  name_en: string;
}

export interface Domain {
  id: string;
  subject_id: string;
  name_nl: string;
  name_en: string;
}

export interface Skill {
  id: string;
  domain_id: string;
  groep: number;
  name_nl: string;
  name_en: string;
  description_en: string | null;
  why_it_matters_en: string | null;
  home_tip_en: string | null;
  source: string;
  verified: boolean;
  sort_order: number;
}

export type ItemType =
  | "multiple_choice"
  | "number_pad"
  | "drag_match"
  | "type_word"
  | "read_and_answer";

export type ItemStatus = "draft" | "approved";

export interface Item {
  id: string;
  skill_id: string;
  type: ItemType;
  status: ItemStatus;
  question_nl: string;
  correct_answer: string;
  distractors: string[] | null;
  explanation_nl: string | null;
  audio_url: string | null;
  metadata: Record<string, unknown> | null;
}
