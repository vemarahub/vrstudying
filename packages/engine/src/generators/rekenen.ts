import type { GeneratedItem } from "../types.js";

type SkillSlug =
  | "getallen_tot_100"
  | "optellen_aftrekken_100"
  | "tafels_1_5_10"
  | "meter_centimeter"
  | "kilogram"
  | "halve_kwart_uren"
  | "geld_tot_100";

interface GeneratorOptions {
  skillSlug: SkillSlug;
  skillId: string;
  seed: number;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function randInt(rand: () => number, min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function uniqueDistractors(
  rand: () => number,
  correct: number,
  min: number,
  max: number,
  count: number
): string[] {
  const set = new Set<number>();
  set.add(correct);
  let attempts = 0;
  while (set.size < count + 1 && attempts < 100) {
    const d = randInt(rand, min, max);
    set.add(d);
    attempts++;
  }
  set.delete(correct);
  return [...set].slice(0, count).map(String);
}

export function generateRekenenItem(opts: GeneratorOptions): GeneratedItem {
  const rand = seededRandom(opts.seed);

  switch (opts.skillSlug) {
    case "getallen_tot_100":
      return generateGetallenTot100(rand, opts.skillId);
    case "optellen_aftrekken_100":
      return generateOptellenAftrekken(rand, opts.skillId);
    case "tafels_1_5_10":
      return generateTafels(rand, opts.skillId);
    case "meter_centimeter":
      return generateMeterCm(rand, opts.skillId);
    case "kilogram":
      return generateKilogram(rand, opts.skillId);
    case "halve_kwart_uren":
      return generateKlok(rand, opts.skillId);
    case "geld_tot_100":
      return generateGeld(rand, opts.skillId);
    default:
      throw new Error(`Unknown skill slug: ${opts.skillSlug}`);
  }
}

function generateGetallenTot100(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const variant = randInt(rand, 0, 2);
  if (variant === 0) {
    const num = randInt(rand, 10, 99);
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `Hoeveel tientallen heeft het getal ${num}?`,
      correct_answer: String(tens),
      distractors: uniqueDistractors(rand, tens, 0, 9, 3),
      explanation_nl: `${num} = ${tens} tientallen en ${ones} eenheden.`,
    };
  } else if (variant === 1) {
    const a = randInt(rand, 10, 99);
    const b = randInt(rand, 10, 99);
    while (b === a) {
      return generateGetallenTot100(rand, skillId);
    }
    const bigger = a > b;
    return {
      skill_id: skillId,
      type: "multiple_choice",
      question_nl: `Welk getal is groter: ${a} of ${b}?`,
      correct_answer: String(bigger ? a : b),
      distractors: [String(bigger ? b : a)],
      explanation_nl: `${Math.max(a, b)} is groter dan ${Math.min(a, b)}.`,
    };
  } else {
    const tens = randInt(rand, 1, 9);
    const ones = randInt(rand, 0, 9);
    const answer = tens * 10 + ones;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `${tens} tientallen en ${ones} eenheden. Welk getal is dat?`,
      correct_answer: String(answer),
      distractors: uniqueDistractors(rand, answer, 10, 99, 3),
      explanation_nl: `${tens} tientallen en ${ones} eenheden = ${answer}.`,
    };
  }
}

function generateOptellenAftrekken(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const isAddition = rand() > 0.5;
  if (isAddition) {
    const a = randInt(rand, 10, 60);
    const b = randInt(rand, 5, 99 - a);
    const answer = a + b;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `${a} + ${b} = ?`,
      correct_answer: String(answer),
      distractors: uniqueDistractors(rand, answer, Math.max(0, answer - 10), answer + 10, 3),
      explanation_nl: `${a} + ${b} = ${answer}.`,
    };
  } else {
    const answer = randInt(rand, 1, 50);
    const b = randInt(rand, 5, 40);
    const a = answer + b;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `${a} - ${b} = ?`,
      correct_answer: String(answer),
      distractors: uniqueDistractors(rand, answer, Math.max(0, answer - 10), answer + 10, 3),
      explanation_nl: `${a} - ${b} = ${answer}.`,
    };
  }
}

function generateTafels(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const tables = [1, 2, 3, 4, 5, 10];
  const table = tables[randInt(rand, 0, tables.length - 1)];
  const multiplier = randInt(rand, 1, 10);
  const answer = table * multiplier;
  return {
    skill_id: skillId,
    type: "number_pad",
    question_nl: `${table} × ${multiplier} = ?`,
    correct_answer: String(answer),
    distractors: uniqueDistractors(rand, answer, Math.max(1, answer - 5), answer + 5, 3),
    explanation_nl: `${table} × ${multiplier} = ${answer}.`,
  };
}

function generateMeterCm(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const variant = randInt(rand, 0, 1);
  if (variant === 0) {
    const meters = randInt(rand, 1, 5);
    const cm = randInt(rand, 0, 99);
    const totalCm = meters * 100 + cm;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `${meters} meter en ${cm} centimeter. Hoeveel centimeter is dat in totaal?`,
      correct_answer: String(totalCm),
      distractors: uniqueDistractors(rand, totalCm, totalCm - 50, totalCm + 50, 3),
      explanation_nl: `${meters} m = ${meters * 100} cm. ${meters * 100} + ${cm} = ${totalCm} cm.`,
    };
  } else {
    const totalCm = randInt(rand, 100, 500);
    const meters = Math.floor(totalCm / 100);
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `${totalCm} centimeter. Hoeveel hele meters is dat?`,
      correct_answer: String(meters),
      distractors: uniqueDistractors(rand, meters, 0, 6, 3),
      explanation_nl: `${totalCm} cm = ${meters} meter en ${totalCm - meters * 100} cm.`,
    };
  }
}

function generateKilogram(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const items = [
    { name: "een appel", kg: 0 },
    { name: "een fiets", kg: 15 },
    { name: "een auto", kg: 1000 },
    { name: "een kat", kg: 4 },
    { name: "een boek", kg: 0 },
    { name: "een tafel", kg: 20 },
  ];
  const a = items[randInt(rand, 0, items.length - 1)];
  const b = items[randInt(rand, 0, items.length - 1)];
  while (a === b) {
    return generateKilogram(rand, skillId);
  }
  const heavier = a.kg >= b.kg ? a : b;
  const lighter = a.kg >= b.kg ? b : a;
  return {
    skill_id: skillId,
    type: "multiple_choice",
    question_nl: `Wat is zwaarder: ${a.name} of ${b.name}?`,
    correct_answer: heavier.name,
    distractors: [lighter.name],
    explanation_nl: `${heavier.name[0].toUpperCase() + heavier.name.slice(1)} is zwaarder dan ${lighter.name}.`,
  };
}

function generateKlok(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const hour = randInt(rand, 1, 12);
  const minuteOptions = [0, 15, 30, 45];
  const minutes = minuteOptions[randInt(rand, 0, 3)];
  const timeNames: Record<number, string> = {
    0: `${hour} uur`,
    15: `kwart over ${hour}`,
    30: `half ${hour === 12 ? 1 : hour + 1}`,
    45: `kwart voor ${hour === 12 ? 1 : hour + 1}`,
  };
  const correctName = timeNames[minutes];
  const otherMinutes = minuteOptions.filter((m) => m !== minutes);
  const distractors = otherMinutes.map((m) => timeNames[m]);

  return {
    skill_id: skillId,
    type: "multiple_choice",
    question_nl: `De klok wijst ${hour}:${String(minutes).padStart(2, "0")} aan. Hoe laat is het?`,
    correct_answer: correctName,
    distractors,
    explanation_nl: `${hour}:${String(minutes).padStart(2, "0")} is ${correctName}.`,
  };
}

function generateGeld(
  rand: () => number,
  skillId: string
): GeneratedItem {
  const variant = randInt(rand, 0, 1);
  if (variant === 0) {
    const price = randInt(rand, 5, 50);
    const paid = randInt(rand, price + 1, Math.min(price + 50, 100));
    const change = paid - price;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `Iets kost €${price}. Je betaalt met €${paid}. Hoeveel wisselgeld krijg je?`,
      correct_answer: String(change),
      distractors: uniqueDistractors(rand, change, Math.max(1, change - 5), change + 5, 3),
      explanation_nl: `€${paid} - €${price} = €${change} wisselgeld.`,
    };
  } else {
    const a = randInt(rand, 2, 30);
    const b = randInt(rand, 2, 30);
    const total = a + b;
    return {
      skill_id: skillId,
      type: "number_pad",
      question_nl: `Je koopt iets van €${a} en iets van €${b}. Hoeveel moet je betalen?`,
      correct_answer: String(total),
      distractors: uniqueDistractors(rand, total, Math.max(1, total - 5), total + 10, 3),
      explanation_nl: `€${a} + €${b} = €${total}.`,
    };
  }
}
