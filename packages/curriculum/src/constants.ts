import type { Subject, Domain } from "./types.js";

export const SUBJECTS: Subject[] = [
  { id: "rekenen", name_nl: "Rekenen", name_en: "Maths" },
  { id: "nederlands", name_nl: "Nederlands", name_en: "Dutch Language" },
];

export const DOMAINS: Domain[] = [
  { id: "getallen", subject_id: "rekenen", name_nl: "Getallen", name_en: "Numbers" },
  { id: "verhoudingen", subject_id: "rekenen", name_nl: "Verhoudingen", name_en: "Ratios" },
  { id: "meten", subject_id: "rekenen", name_nl: "Meten en meetkunde", name_en: "Measurement & Geometry" },
  { id: "verbanden", subject_id: "rekenen", name_nl: "Verbanden", name_en: "Relations & Charts" },
  { id: "spelling", subject_id: "nederlands", name_nl: "Spelling", name_en: "Spelling" },
  { id: "lezen", subject_id: "nederlands", name_nl: "Lezen", name_en: "Reading" },
  { id: "woordenschat", subject_id: "nederlands", name_nl: "Woordenschat", name_en: "Vocabulary" },
];
