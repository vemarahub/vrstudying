import type { Skill } from "./types";

/**
 * Groep 4 rekenen catalog. Stable `key`s tie a skill to its question generator.
 * Every entry is `verified: false` until checked against the sources in docs/CURRICULUM_SOURCES.md.
 */
export interface CatalogSkill extends Omit<Skill, "id"> {
  key: string;
  /** Lowercase fragments that identify the matching legacy DB row by its Dutch name. */
  match_nl: string[];
  emoji: string;
}

const base = { groep: 4, source: "SLO Tussendoelen rekenen-wiskunde 2017", verified: false } as const;

export const GROEP4_REKENEN: CatalogSkill[] = [
  { ...base, key: "getallen", domain_id: "getallen", sort_order: 10, emoji: "🔢", match_nl: ["getallen"],
    name_nl: "Getallen tot 100", name_en: "Numbers to 100",
    description_en: "Tens and ones, comparing numbers, the number line, the number just before and after.",
    why_it_matters_en: "Every other maths skill builds on understanding how numbers up to 100 are made.",
    home_tip_en: "Ask: 'What is 10 more than 47? 10 less?' while walking or in the car." },
  { ...base, key: "optellen_aftrekken", domain_id: "getallen", sort_order: 20, emoji: "➕", match_nl: ["optellen", "aftrekken"],
    name_nl: "Optellen en aftrekken tot 100", name_en: "Adding and subtracting to 100",
    description_en: "Add and subtract by splitting numbers into tens and ones, including crossing a ten.",
    why_it_matters_en: "Quick, confident mental arithmetic is the main goal of Groep 4 maths.",
    home_tip_en: "Use shop prices: 'This costs 38, that costs 25. How much together?'" },
  { ...base, key: "tafels", domain_id: "getallen", sort_order: 30, emoji: "✖️", match_nl: ["tafels"],
    name_nl: "Tafels van 2, 3, 4, 5 en 10", name_en: "Times tables 2, 3, 4, 5, 10",
    description_en: "Multiplication as equal groups, learning the tables by heart.",
    why_it_matters_en: "Knowing tables by heart frees up thinking for harder problems later.",
    home_tip_en: "Count in steps (3, 6, 9, ...) while climbing stairs." },
  { ...base, key: "delen", domain_id: "getallen", sort_order: 40, emoji: "➗", match_nl: ["delen"],
    name_nl: "Delen", name_en: "Division",
    description_en: "Sharing fairly and making groups; division as the reverse of multiplication.",
    why_it_matters_en: "Division becomes easy when children see it as the reverse of the tables.",
    home_tip_en: "Share snacks: 'We have 12 grapes for 3 people. How many each?'" },
  { ...base, key: "verdubbelen_halveren", domain_id: "getallen", sort_order: 50, emoji: "🪞", match_nl: ["verdubbelen", "halveren"],
    name_nl: "Verdubbelen en halveren", name_en: "Doubling and halving",
    description_en: "Doubles and halves of numbers up to 100.",
    why_it_matters_en: "Doubling and halving are strong mental strategies for tables and addition.",
    home_tip_en: "Play 'double it!' with the numbers on a dice." },
  { ...base, key: "reeksen", domain_id: "getallen", sort_order: 60, emoji: "🔄", match_nl: ["reeksen"],
    name_nl: "Reeksen en patronen", name_en: "Number patterns",
    description_en: "Continue and complete counting sequences forwards and backwards.",
    why_it_matters_en: "Patterns train the sense of number structure behind tables.",
    home_tip_en: "Count backwards in 5s from 100." },
  { ...base, key: "schatten", domain_id: "getallen", sort_order: 70, emoji: "🎯", match_nl: ["schatten"],
    name_nl: "Schatten en afronden", name_en: "Estimating and rounding",
    description_en: "Round to the nearest ten and estimate sums.",
    why_it_matters_en: "Estimating helps children check whether an answer makes sense.",
    home_tip_en: "Estimate the total of your shopping before the till shows it." },
  { ...base, key: "woordsommen", domain_id: "getallen", sort_order: 80, emoji: "📖", match_nl: ["woordsom", "contextopgaven"],
    name_nl: "Woordsommen", name_en: "Word problems",
    description_en: "Turn a short story into the right sum. Adding, taking away, groups and sharing.",
    why_it_matters_en: "Word problems are a big part of the CITO test and are where most children lose points.",
    home_tip_en: "Make up small stories together from daily life: 'We bought 3 bags of 6 rolls...'" },
  { ...base, key: "breuken", domain_id: "verhoudingen", sort_order: 90, emoji: "🍕", match_nl: ["breuk", "helft"],
    name_nl: "De helft en een kwart", name_en: "Halves and quarters",
    description_en: "Halves and quarters of a number or a group.",
    why_it_matters_en: "First step towards fractions in Groep 5.",
    home_tip_en: "Cut a pizza or sandwich into halves and quarters and count the pieces." },
  { ...base, key: "meter_centimeter", domain_id: "meten", sort_order: 100, emoji: "📏", match_nl: ["meter", "centimeter"],
    name_nl: "Meter en centimeter", name_en: "Metres and centimetres",
    description_en: "1 metre is 100 centimetres. Convert and compare lengths.",
    why_it_matters_en: "Measuring links numbers to the real world.",
    home_tip_en: "Measure furniture with a tape measure and guess first." },
  { ...base, key: "gewicht", domain_id: "meten", sort_order: 110, emoji: "⚖️", match_nl: ["kilogram", "gewicht"],
    name_nl: "Kilogram en gram", name_en: "Kilograms and grams",
    description_en: "Compare weights; 1 kilogram is 1000 grams.",
    why_it_matters_en: "Feel for weight helps with cooking and shopping.",
    home_tip_en: "Weigh ingredients when baking together." },
  { ...base, key: "liter", domain_id: "meten", sort_order: 120, emoji: "🥛", match_nl: ["liter", "inhoud"],
    name_nl: "Liter", name_en: "Litres",
    description_en: "Litres and half litres.",
    why_it_matters_en: "Capacity is part of everyday measuring.",
    home_tip_en: "Pour water between bottles and cups and count how many fit." },
  { ...base, key: "klok", domain_id: "meten", sort_order: 130, emoji: "🕐", match_nl: ["uren", "halve", "klok"],
    name_nl: "Klok kijken", name_en: "Telling time",
    description_en: "Whole hours, half hours and quarter hours on analog and digital clocks.",
    why_it_matters_en: "Telling time on an analog clock is taught step by step in Dutch schools.",
    home_tip_en: "Ask 'hoe laat is het?' using an analog clock at home." },
  { ...base, key: "geld", domain_id: "meten", sort_order: 140, emoji: "💶", match_nl: ["geld"],
    name_nl: "Rekenen met geld", name_en: "Money",
    description_en: "Euro notes and coins, paying and change.",
    why_it_matters_en: "Money is the most practical use of number skills.",
    home_tip_en: "Let your child pay and count the change in a shop." },
  { ...base, key: "kalender", domain_id: "meten", sort_order: 150, emoji: "📅", match_nl: ["kalender", "dagen"],
    name_nl: "Dagen en maanden", name_en: "Days and months",
    description_en: "Order of days and months, before and after.",
    why_it_matters_en: "Understanding time units supports planning and the calendar.",
    home_tip_en: "Count down to a birthday on a paper calendar." },
  { ...base, key: "vormen", domain_id: "meten", sort_order: 160, emoji: "🔷", match_nl: ["vormen", "symmetrie"],
    name_nl: "Vormen en symmetrie", name_en: "Shapes and symmetry",
    description_en: "Flat and solid shapes, corners, sides, faces, lines of symmetry.",
    why_it_matters_en: "Geometry vocabulary appears in many CITO questions.",
    home_tip_en: "Go on a shape hunt in the house." },
  { ...base, key: "tabellen", domain_id: "verbanden", sort_order: 170, emoji: "📊", match_nl: ["tabellen", "grafieken"],
    name_nl: "Tabellen lezen", name_en: "Reading tables",
    description_en: "Read simple tables and answer questions about them.",
    why_it_matters_en: "Reading data is a core skill in later years.",
    home_tip_en: "Make a tally table of the cars you see by colour." },
];

const nl = { ...base, source: "LOWAN leerlijnen groep 3-8; SLO leerstoflijnen taalverzorging" } as const;

/** Groep 4 Nederlands: spelling, reading, vocabulary. Spelling topic split between groep 3 and 4 is an estimate. */
export const GROEP4_NEDERLANDS: CatalogSkill[] = [
  { ...nl, key: "klanken", domain_id: "spelling", sort_order: 210, emoji: "🔤", match_nl: ["korte en lange"],
    name_nl: "Korte en lange klanken", name_en: "Short and long vowel sounds",
    description_en: "Spelling words with a short or long vowel: bakker (double consonant) versus water (single).",
    why_it_matters_en: "This rule decides how most Dutch words are spelled, so it comes up everywhere.",
    home_tip_en: "Clap the syllables of a word together, then ask: short or long sound? Short means a double consonant." },
  { ...nl, key: "eer_oor_eur", domain_id: "spelling", sort_order: 220, emoji: "👂", match_nl: ["-eer", "eer, -oor"],
    name_nl: "-eer, -oor en -eur", name_en: "Words ending in -eer, -oor, -eur",
    description_en: "Spell words like deur, kleur, oor and beer.",
    why_it_matters_en: "These sounds are easy to mix up. They are learned as word pictures.",
    home_tip_en: "Make a small collection of deur, kleur, geur on the fridge and test a word each day." },
  { ...nl, key: "aai_ooi_oei", domain_id: "spelling", sort_order: 230, emoji: "🦈", match_nl: ["-aai", "aai, -ooi"],
    name_nl: "-aai, -ooi en -oei", name_en: "Words with aai, ooi, oei",
    description_en: "Words like haai, mooi, boei, always ending with an i.",
    why_it_matters_en: "Children often write a j or y at the end. The rule is: always i.",
    home_tip_en: "Look for these words in picture books and spot the i at the end." },
  { ...nl, key: "ei_ij", domain_id: "spelling", sort_order: 240, emoji: "🚆", match_nl: ["ei en ij"],
    name_nl: "ei en ij", name_en: "ei and ij",
    description_en: "Learn which words are spelled with ei (trein) and which with ij (tijd).",
    why_it_matters_en: "ei and ij sound identical, so this needs memory, not a rule.",
    home_tip_en: "Keep a family list: ei-words on the left, ij-words on the right, add a new word each day." },
  { ...nl, key: "d_t", domain_id: "spelling", sort_order: 250, emoji: "🐕", match_nl: ["-d en -t", "d en t"],
    name_nl: "-d en -t aan het eind", name_en: "Final d or t",
    description_en: "Hond or hont? Make the word longer (honden) to hear the d.",
    why_it_matters_en: "This 'make it longer' trick is the same one used later for verbs.",
    home_tip_en: "When your child writes a word, ask: 'Say it with more than one. Do you hear a d or a t?'" },
  { ...nl, key: "verkleinwoorden", domain_id: "spelling", sort_order: 260, emoji: "🐣", match_nl: ["verkleinwoord"],
    name_nl: "Verkleinwoorden", name_en: "Diminutives",
    description_en: "Making words small with -je, -tje, -pje and -etje.",
    why_it_matters_en: "Dutch uses diminutives all the time, in speech and in writing.",
    home_tip_en: "Play 'make it tiny': huis becomes huisje, boom becomes boompje." },
  { ...nl, key: "open_gesloten", domain_id: "spelling", sort_order: 270, emoji: "🧩", match_nl: ["open en gesloten"],
    name_nl: "Open en gesloten lettergrepen", name_en: "Open and closed syllables",
    description_en: "Splitting words into syllables to know when a consonant doubles.",
    why_it_matters_en: "Closed syllables explain double consonants.",
    home_tip_en: "Tap out the syllables on the table and say if each one ends in a vowel or a consonant." },
  { ...nl, key: "meervouden", domain_id: "spelling", sort_order: 280, emoji: "👥", match_nl: ["meervoud"],
    name_nl: "Meervouden", name_en: "Plurals",
    description_en: "Plural with -en, -s or 's (boeken, tafels, foto's).",
    why_it_matters_en: "Plurals are used in almost every sentence.",
    home_tip_en: "Point at things in the room and say the plural out loud, then write one." },
  { ...nl, key: "samengestelde", domain_id: "spelling", sort_order: 290, emoji: "🧱", match_nl: ["samengestelde"],
    name_nl: "Samengestelde woorden", name_en: "Compound words",
    description_en: "Two words written as one: fiets + band = fietsband.",
    why_it_matters_en: "Dutch builds long words from short ones. English speakers often add a space by mistake.",
    home_tip_en: "Build funny compound words together and then check if they exist." },
  { ...nl, key: "au_ou_ui_eu", domain_id: "spelling", sort_order: 300, emoji: "🏠", match_nl: ["au, ou", "au en ou"],
    name_nl: "au/ou, ui en eu", name_en: "au/ou, ui and eu",
    description_en: "Spelling words with au or ou, ui and eu.",
    why_it_matters_en: "au and ou sound the same, so the word picture has to be learned.",
    home_tip_en: "Read a short text together and circle every au, ou, ui and eu." },
  { ...nl, key: "hoofdletter_punt", domain_id: "spelling", sort_order: 310, emoji: "✍️", match_nl: ["hoofdletter"],
    name_nl: "Hoofdletters en leestekens", name_en: "Capitals and punctuation",
    description_en: "A sentence starts with a capital and ends with a full stop, question mark or exclamation mark. Names get capitals.",
    why_it_matters_en: "Good habits in writing start here.",
    home_tip_en: "When your child writes a note, ask them to check the first letter and the last sign." },
  { ...nl, key: "begrijpend_lezen", domain_id: "lezen", sort_order: 400, emoji: "📖", match_nl: ["begrijpend", "lezen"],
    name_nl: "Begrijpend lezen", name_en: "Reading comprehension",
    description_en: "Read a short text and answer questions: what does it say, what can you work out, what does a word mean.",
    why_it_matters_en: "Reading comprehension is a major part of the CITO test and helps in every subject.",
    home_tip_en: "Read together for 10 minutes. Ask: 'What happened first? Why did they do that? How do they feel?'" },
  { ...nl, key: "woordenschat", domain_id: "woordenschat", sort_order: 500, emoji: "📚", match_nl: ["woordenschat"],
    name_nl: "Woordenschat", name_en: "Vocabulary",
    description_en: "Word meanings, opposites, synonyms and word groups.",
    why_it_matters_en: "A big vocabulary makes reading easier and is the best help for expat children.",
    home_tip_en: "Learn three new Dutch words a day from a book or a sign, and use each one in a sentence." },
];

export const NEDERLANDS_DOMAINS = ["spelling", "lezen", "woordenschat"];
const DOMAIN_DEFAULT: Record<string, string> = { lezen: "begrijpend_lezen", woordenschat: "woordenschat" };

export const ALL_GROEP4 = [...GROEP4_REKENEN, ...GROEP4_NEDERLANDS];

/** Catalog key for a skill row. Rekenen and Nederlands are matched separately so names cannot clash. */
export function skillKeyFromName(nameNl: string, domainId?: string): string | null {
  const n = nameNl.toLowerCase();
  const isNl = domainId !== undefined && NEDERLANDS_DOMAINS.includes(domainId);
  if (domainId !== undefined && isNl) {
    const hit = GROEP4_NEDERLANDS.find((s) => s.domain_id === domainId && s.match_nl.some((m) => n.includes(m)));
    return hit?.key ?? DOMAIN_DEFAULT[domainId] ?? null;
  }
  const hit = GROEP4_REKENEN.find((s) => s.match_nl.some((m) => n.includes(m)));
  return hit?.key ?? null;
}
