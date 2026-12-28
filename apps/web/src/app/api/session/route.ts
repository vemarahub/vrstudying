import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { child_id, skill_id } = body;
  if (!child_id) {
    return NextResponse.json({ error: "child_id required" }, { status: 400 });
  }

  const sql = getDb();

  const child = await sql`
    SELECT id, groep FROM child_profile WHERE id = ${child_id}
  `;
  if (child.length === 0) {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  let skills;
  if (skill_id) {
    skills = await sql`
      SELECT s.id, s.name_nl, s.domain_id, d.name_nl as domain_name_nl
      FROM skill s
      JOIN domain d ON d.id = s.domain_id
      WHERE s.id = ${skill_id} AND s.groep = ${child[0].groep}
      ORDER BY s.sort_order
    `;
  } else {
    skills = await sql`
      SELECT s.id, s.name_nl, s.domain_id, d.name_nl as domain_name_nl
      FROM skill s
      JOIN domain d ON d.id = s.domain_id
      WHERE s.groep = ${child[0].groep}
      ORDER BY s.sort_order
    `;
  }

  const session = await sql`
    INSERT INTO session (child_id) VALUES (${child_id}) RETURNING id
  `;

  const maxItems = skill_id ? 10 : 15;
  const itemsPerSkill = skill_id ? 10 : 2;
  const items: Array<Record<string, unknown>> = [];
  const usedQuestions = new Set<string>();
  const baseSeed = Date.now() ^ 0xdeadbeef;

  for (const skill of skills) {
    let generated = 0;
    let attempt = 0;
    while (generated < itemsPerSkill && items.length < maxItems && attempt < 50) {
      const seed = baseSeed * 31 + items.length * 7919 + attempt * 104729;
      const q = generateQuestion(skill, seed);
      const keyFull = q.question + "|" + q.correct_answer;
      const keyText = q.question;
      if (!usedQuestions.has(keyFull) && !usedQuestions.has(keyText)) {
        usedQuestions.add(keyFull);
        usedQuestions.add(keyText);
        items.push({ ...q, skill_name: skill.name_nl, domain_name: skill.domain_name_nl });
        generated++;
      }
      attempt++;
    }
  }

  // Shuffle items so skills are interleaved
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  return NextResponse.json({
    session_id: session[0].id,
    items,
    child_name: child[0].display_name,
  });
}

function seededRandom(seed: number): () => number {
  let s = seed & 0x7fffffff;
  if (s === 0) s = 1;
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function randInt(rand: () => number, min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function uniqueDistractors(rand: () => number, correct: number, min: number, max: number, count: number): string[] {
  const set = new Set<number>([correct]);
  let attempts = 0;
  while (set.size < count + 1 && attempts < 100) {
    set.add(randInt(rand, min, max));
    attempts++;
  }
  set.delete(correct);
  return [...set].slice(0, count).map(String);
}

function generateQuestion(skill: Record<string, string>, seed: number) {
  const rand = seededRandom(seed);

  if (skill.domain_id === "spelling") {
    return generateSpellingQuestion(rand, skill.id, skill.name_nl);
  }
  return generateRekenenQuestion(rand, skill.id, skill.name_nl);
}

function generateRekenenQuestion(rand: () => number, skillId: string, skillName: string): { skill_id: string; question: string; correct_answer: string; options: string[]; explanation: string; type: string } {
  if (skillName.includes("Getallen")) {
    const variant = randInt(rand, 0, 2);
    if (variant === 0) {
      const num = randInt(rand, 10, 99);
      const tens = Math.floor(num / 10);
      const options = shuffleWithCorrect(rand, String(tens), uniqueDistractors(rand, tens, 0, 9, 3));
      return { skill_id: skillId, question: `Hoeveel tientallen heeft ${num}?`, correct_answer: String(tens), options, explanation: `${num} = ${tens} tientallen en ${num % 10} eenheden.`, type: "multiple_choice" };
    } else if (variant === 1) {
      const a = randInt(rand, 10, 99);
      let b = randInt(rand, 10, 99);
      while (b === a) b = randInt(rand, 10, 99);
      const bigger = Math.max(a, b);
      const smaller = Math.min(a, b);
      return { skill_id: skillId, question: `Welk getal is groter: ${a} of ${b}?`, correct_answer: String(bigger), options: [String(a), String(b)], explanation: `${bigger} is groter dan ${smaller}.`, type: "multiple_choice" };
    } else {
      const tens = randInt(rand, 1, 9);
      const ones = randInt(rand, 0, 9);
      const answer = tens * 10 + ones;
      const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, 10, 99, 3));
      return { skill_id: skillId, question: `${tens} tientallen en ${ones} eenheden. Welk getal is dat?`, correct_answer: String(answer), options, explanation: `${tens} tientallen en ${ones} eenheden = ${answer}.`, type: "multiple_choice" };
    }
  }
  if (skillName.includes("Optellen") || skillName.includes("aftrekken")) {
    const isAdd = rand() > 0.5;
    if (isAdd) {
      const a = randInt(rand, 10, 60);
      const b = randInt(rand, 5, 99 - a);
      const answer = a + b;
      const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, Math.max(0, answer - 10), answer + 10, 3));
      return { skill_id: skillId, question: `${a} + ${b} = ?`, correct_answer: String(answer), options, explanation: `${a} + ${b} = ${answer}`, type: "multiple_choice" };
    }
    const answer = randInt(rand, 1, 50);
    const b = randInt(rand, 5, 40);
    const a = answer + b;
    const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, Math.max(0, answer - 10), answer + 10, 3));
    return { skill_id: skillId, question: `${a} - ${b} = ?`, correct_answer: String(answer), options, explanation: `${a} - ${b} = ${answer}`, type: "multiple_choice" };
  }
  if (skillName.includes("Tafels") || skillName.includes("tafels")) {
    const tables = [1, 2, 3, 4, 5, 10];
    const table = tables[randInt(rand, 0, tables.length - 1)];
    const mult = randInt(rand, 1, 10);
    const answer = table * mult;
    const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, Math.max(1, answer - 5), answer + 5, 3));
    return { skill_id: skillId, question: `${table} × ${mult} = ?`, correct_answer: String(answer), options, explanation: `${table} × ${mult} = ${answer}`, type: "multiple_choice" };
  }
  if (skillName.includes("Meter") || skillName.includes("centimeter")) {
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      const m = randInt(rand, 1, 5);
      const cm = randInt(rand, 0, 99);
      const total = m * 100 + cm;
      const options = shuffleWithCorrect(rand, String(total), uniqueDistractors(rand, total, total - 50, total + 50, 3));
      return { skill_id: skillId, question: `${m} meter en ${cm} cm. Hoeveel cm in totaal?`, correct_answer: String(total), options, explanation: `${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${total} cm.`, type: "multiple_choice" };
    } else {
      const total = randInt(rand, 100, 500);
      const m = Math.floor(total / 100);
      const options = shuffleWithCorrect(rand, String(m), uniqueDistractors(rand, m, 0, 6, 3));
      return { skill_id: skillId, question: `${total} cm. Hoeveel hele meters is dat?`, correct_answer: String(m), options, explanation: `${total} cm = ${m} meter en ${total - m * 100} cm.`, type: "multiple_choice" };
    }
  }
  if (skillName.includes("Kilogram")) {
    const things = [
      { name: "een appel", kg: 0.2 },
      { name: "een fiets", kg: 15 },
      { name: "een auto", kg: 1000 },
      { name: "een kat", kg: 4 },
      { name: "een boek", kg: 0.5 },
      { name: "een tafel", kg: 20 },
      { name: "een muis", kg: 0.03 },
      { name: "een hond", kg: 10 },
    ];
    const a = things[randInt(rand, 0, things.length - 1)];
    let b = things[randInt(rand, 0, things.length - 1)];
    while (b.name === a.name) b = things[randInt(rand, 0, things.length - 1)];
    const heavier = a.kg >= b.kg ? a : b;
    return { skill_id: skillId, question: `Wat is zwaarder: ${a.name} of ${b.name}?`, correct_answer: heavier.name, options: [a.name, b.name], explanation: `${heavier.name[0].toUpperCase() + heavier.name.slice(1)} is zwaarder.`, type: "multiple_choice" };
  }
  if (skillName.includes("uren") || skillName.includes("Halve")) {
    const hour = randInt(rand, 1, 12);
    const mins = [0, 15, 30, 45][randInt(rand, 0, 3)];
    const names: Record<number, string> = {
      0: `${hour} uur`,
      15: `kwart over ${hour}`,
      30: `half ${hour === 12 ? 1 : hour + 1}`,
      45: `kwart voor ${hour === 12 ? 1 : hour + 1}`,
    };
    const correct = names[mins];
    const distractors = Object.values(names).filter((n) => n !== correct);
    return { skill_id: skillId, question: `De klok wijst ${hour}:${String(mins).padStart(2, "0")} aan. Hoe laat is het?`, correct_answer: correct, options: shuffleArray(rand, [correct, ...distractors]), explanation: `${hour}:${String(mins).padStart(2, "0")} is ${correct}.`, type: "multiple_choice" };
  }
  if (skillName.includes("Geld") || skillName.includes("geld")) {
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      const price = randInt(rand, 5, 40);
      const paid = randInt(rand, price + 1, Math.min(price + 30, 100));
      const change = paid - price;
      const options = shuffleWithCorrect(rand, String(change), uniqueDistractors(rand, change, Math.max(1, change - 5), change + 5, 3));
      return { skill_id: skillId, question: `Iets kost €${price}. Je betaalt €${paid}. Hoeveel wisselgeld?`, correct_answer: String(change), options, explanation: `€${paid} - €${price} = €${change}`, type: "multiple_choice" };
    } else {
      const a = randInt(rand, 2, 30);
      const b = randInt(rand, 2, 30);
      const total = a + b;
      const options = shuffleWithCorrect(rand, String(total), uniqueDistractors(rand, total, Math.max(1, total - 5), total + 10, 3));
      return { skill_id: skillId, question: `Je koopt iets van €${a} en iets van €${b}. Hoeveel moet je betalen?`, correct_answer: String(total), options, explanation: `€${a} + €${b} = €${total}`, type: "multiple_choice" };
    }
  }
  // Fallback
  const a = randInt(rand, 1, 20);
  const b = randInt(rand, 1, 20);
  const answer = a + b;
  const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, Math.max(1, answer - 5), answer + 5, 3));
  return { skill_id: skillId, question: `${a} + ${b} = ?`, correct_answer: String(answer), options, explanation: `${a} + ${b} = ${answer}`, type: "multiple_choice" };
}

function generateSpellingQuestion(rand: () => number, skillId: string, skillName: string) {
  const spellingItems: Record<string, Array<{ q: string; a: string; d: string[]; e: string }>> = {
    "Korte en lange klanken": [
      { q: "Welk woord heeft een lange klank?", a: "maan", d: ["man", "mat", "mas"], e: "Maan heeft een lange 'aa' klank. Man heeft een korte 'a' klank." },
      { q: "Welk woord heeft een korte klank?", a: "bos", d: ["boos", "boom", "boot"], e: "Bos heeft een korte 'o' klank. Boos heeft een lange 'oo' klank." },
      { q: "Welk woord heeft een lange klank?", a: "beet", d: ["bed", "bek", "bes"], e: "Beet heeft een lange 'ee' klank." },
      { q: "Welk woord heeft een korte klank?", a: "mus", d: ["muur", "muis", "moes"], e: "Mus heeft een korte 'u' klank." },
      { q: "Welk woord heeft een lange klank?", a: "roos", d: ["rok", "rot", "rom"], e: "Roos heeft een lange 'oo' klank." },
      { q: "Welk woord heeft een korte klank?", a: "pit", d: ["piep", "piet", "pier"], e: "Pit heeft een korte 'i' klank." },
    ],
    "-eer, -oor, -eur": [
      { q: "Welk woord eindigt op -eer?", a: "beer", d: ["boor", "beur", "baar"], e: "Beer eindigt op -eer." },
      { q: "Wat is het juiste woord? De ... is open.", a: "deur", d: ["deer", "door", "dur"], e: "De deur is open. Deur eindigt op -eur." },
      { q: "Welk woord eindigt op -oor?", a: "voor", d: ["veer", "veur", "ver"], e: "Voor eindigt op -oor." },
      { q: "Welk woord eindigt op -eur?", a: "kleur", d: ["kleer", "kloor", "klar"], e: "Kleur eindigt op -eur." },
      { q: "Welk woord eindigt op -eer?", a: "meer", d: ["moor", "meur", "maar"], e: "Meer eindigt op -eer." },
    ],
    "-aai, -ooi, -oei": [
      { q: "Welk woord eindigt op -ooi?", a: "mooi", d: ["maai", "moei", "moi"], e: "Mooi eindigt op -ooi." },
      { q: "Welk woord eindigt op -aai?", a: "draai", d: ["drooi", "droei", "droi"], e: "Draai eindigt op -aai." },
      { q: "De plant begint te ...?", a: "groeien", d: ["graaien", "grooien", "groien"], e: "Groeien — de stam is groei (met -oei)." },
      { q: "Welk woord eindigt op -aai?", a: "kraai", d: ["krooi", "kroei", "kroi"], e: "Kraai eindigt op -aai." },
      { q: "Welk woord eindigt op -ooi?", a: "kooi", d: ["kaai", "koei", "koi"], e: "Kooi eindigt op -ooi." },
    ],
    "ei en ij": [
      { q: "Wat is juist? Ik heb p...n.", a: "pijn", d: ["pein", "pien", "piijn"], e: "Pijn wordt geschreven met ij." },
      { q: "Wat is juist? Het ... is rond.", a: "ei", d: ["ij", "eij", "iei"], e: "Een ei (van de kip) wordt geschreven met ei." },
      { q: "Welk woord schrijf je met ei?", a: "klein", d: ["klijn", "klijne", "klien"], e: "Klein wordt geschreven met ei." },
      { q: "Welk woord schrijf je met ij?", a: "vrij", d: ["vrei", "vreij", "vri"], e: "Vrij wordt geschreven met ij." },
      { q: "Welk woord schrijf je met ei?", a: "trein", d: ["trijn", "trein", "trien"], e: "Trein wordt geschreven met ei." },
    ],
    "-d en -t": [
      { q: "Wat is juist: hond of hont?", a: "hond", d: ["hont"], e: "Hond → maak het langer: honden. Je hoort een d, dus je schrijft hond." },
      { q: "Wat is juist: paard of paart?", a: "paard", d: ["paart"], e: "Paard → maak het langer: paarden. Je hoort een d." },
      { q: "Wat is juist: boot of bood?", a: "boot", d: ["bood"], e: "Boot → maak het langer: boten. Je hoort een t, dus je schrijft boot." },
      { q: "Wat is juist: brood of broot?", a: "brood", d: ["broot"], e: "Brood → maak het langer: broden. Je hoort een d, dus je schrijft brood." },
      { q: "Wat is juist: fiets of fieds?", a: "fiets", d: ["fieds"], e: "Fiets → maak het langer: fietsen. Je hoort een ts, dus je schrijft fiets." },
    ],
    "Verkleinwoorden": [
      { q: "Wat is het verkleinwoord van 'huis'?", a: "huisje", d: ["huistje", "huispje", "huisetje"], e: "Huis → huisje (na s komt -je)." },
      { q: "Wat is het verkleinwoord van 'boom'?", a: "boompje", d: ["boomje", "boomtje", "boometje"], e: "Boom → boompje (na m komt -pje)." },
      { q: "Wat is het verkleinwoord van 'ring'?", a: "ringetje", d: ["ringje", "ringtje", "ringpje"], e: "Ring → ringetje (na ng komt -etje)." },
      { q: "Wat is het verkleinwoord van 'bal'?", a: "balletje", d: ["balje", "baltje", "balpje"], e: "Bal → balletje (na l komt -letje)." },
      { q: "Wat is het verkleinwoord van 'man'?", a: "mannetje", d: ["manje", "mantje", "manpje"], e: "Man → mannetje (na n komt -netje)." },
    ],
    "Open en gesloten": [
      { q: "Is 'ma-ken' een open of gesloten lettergreep?", a: "open (ma eindigt op een klinker)", d: ["gesloten"], e: "Ma- eindigt op de klinker 'a', dus het is een open lettergreep." },
      { q: "Is 'man-den' een open of gesloten lettergreep?", a: "gesloten (man eindigt op een medeklinker)", d: ["open"], e: "Man- eindigt op de medeklinker 'n', dus het is een gesloten lettergreep." },
      { q: "Is 'lo-pen' een open of gesloten lettergreep?", a: "open (lo eindigt op een klinker)", d: ["gesloten"], e: "Lo- eindigt op de klinker 'o', dus het is een open lettergreep." },
      { q: "Is 'kat-ten' een open of gesloten lettergreep?", a: "gesloten (kat eindigt op een medeklinker)", d: ["open"], e: "Kat- eindigt op de medeklinker 't', dus het is een gesloten lettergreep." },
    ],
  };

  let items: Array<{ q: string; a: string; d: string[]; e: string }> = [];
  for (const [key, value] of Object.entries(spellingItems)) {
    if (skillName.includes(key) || skillName.toLowerCase().includes(key.toLowerCase())) {
      items = value;
      break;
    }
  }

  if (items.length === 0) {
    items = Object.values(spellingItems).flat();
  }

  const item = items[randInt(rand, 0, items.length - 1)];
  const options = shuffleArray(rand, [item.a, ...item.d]);
  return {
    skill_id: skillId,
    question: item.q,
    correct_answer: item.a,
    options,
    explanation: item.e,
    type: "multiple_choice",
  };
}

function shuffleWithCorrect(rand: () => number, correct: string, distractors: string[]): string[] {
  return shuffleArray(rand, [correct, ...distractors]);
}

function shuffleArray<T>(rand: () => number, arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
