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
  if (skill.domain_id === "lezen") {
    return generateLezenQuestion(rand, skill.id);
  }
  if (skill.domain_id === "woordenschat") {
    return generateWoordenschatQuestion(rand, skill.id);
  }
  if (skill.domain_id === "verbanden") {
    return generateVerbandenQuestion(rand, skill.id, skill.name_nl);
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
  if (skillName.includes("Delen")) {
    const divisors = [2, 3, 4, 5, 10];
    const divisor = divisors[randInt(rand, 0, divisors.length - 1)];
    const quotient = randInt(rand, 2, Math.floor(50 / divisor));
    const dividend = divisor * quotient;
    const variant = randInt(rand, 0, 2);
    if (variant === 0) {
      const items = ["snoepjes", "stickers", "koekjes", "knikkers", "potloden"];
      const item = items[randInt(rand, 0, items.length - 1)];
      const options = shuffleWithCorrect(rand, String(quotient), uniqueDistractors(rand, quotient, Math.max(1, quotient - 3), quotient + 3, 3));
      return { skill_id: skillId, question: `${dividend} ${item} verdelen over ${divisor} kinderen. Hoeveel krijgt elk kind?`, correct_answer: String(quotient), options, explanation: `${dividend} ÷ ${divisor} = ${quotient}`, type: "multiple_choice" };
    } else if (variant === 1) {
      const options = shuffleWithCorrect(rand, String(quotient), uniqueDistractors(rand, quotient, Math.max(1, quotient - 3), quotient + 3, 3));
      return { skill_id: skillId, question: `${dividend} ÷ ${divisor} = ?`, correct_answer: String(quotient), options, explanation: `${dividend} ÷ ${divisor} = ${quotient}`, type: "multiple_choice" };
    } else {
      const options = shuffleWithCorrect(rand, String(divisor), uniqueDistractors(rand, divisor, Math.max(1, divisor - 2), divisor + 3, 3));
      return { skill_id: skillId, question: `${dividend} ÷ ? = ${quotient}`, correct_answer: String(divisor), options, explanation: `${dividend} ÷ ${divisor} = ${quotient}`, type: "multiple_choice" };
    }
  }
  if (skillName.includes("Reeksen")) {
    const steps = [2, 3, 5, 10, -2, -5, -10];
    const step = steps[randInt(rand, 0, steps.length - 1)];
    const len = randInt(rand, 4, 5);
    let start: number;
    if (step > 0) {
      start = randInt(rand, 1, 20);
    } else {
      start = randInt(rand, 50, 100);
    }
    const seq: number[] = [];
    for (let i = 0; i < len; i++) seq.push(start + i * step);
    const answer = start + len * step;
    if (answer < 0 || answer > 200) {
      const a2 = randInt(rand, 1, 20);
      const b2 = randInt(rand, 1, 20);
      const ans = a2 + b2;
      const opts = shuffleWithCorrect(rand, String(ans), uniqueDistractors(rand, ans, Math.max(1, ans - 5), ans + 5, 3));
      return { skill_id: skillId, question: `${a2} + ${b2} = ?`, correct_answer: String(ans), options: opts, explanation: `${a2} + ${b2} = ${ans}`, type: "multiple_choice" };
    }
    const seqStr = seq.join(", ");
    const options = shuffleWithCorrect(rand, String(answer), uniqueDistractors(rand, answer, Math.max(0, answer - Math.abs(step) * 2), answer + Math.abs(step) * 2, 3));
    const direction = step > 0 ? `+${step}` : `${step}`;
    return { skill_id: skillId, question: `${seqStr}, ? Welk getal komt hierna?`, correct_answer: String(answer), options, explanation: `De reeks gaat steeds ${direction}. ${seq[seq.length - 1]} ${step > 0 ? "+" : "−"} ${Math.abs(step)} = ${answer}.`, type: "multiple_choice" };
  }
  if (skillName.includes("Schatten")) {
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      const num = randInt(rand, 11, 99);
      const rounded = Math.round(num / 10) * 10;
      const options = shuffleWithCorrect(rand, String(rounded), uniqueDistractors(rand, rounded, Math.max(0, rounded - 20), rounded + 20, 3));
      return { skill_id: skillId, question: `Rond ${num} af naar het dichtstbijzijnde tiental.`, correct_answer: String(rounded), options, explanation: `${num} afgerond is ${rounded}.`, type: "multiple_choice" };
    } else {
      const a = randInt(rand, 11, 55);
      const b = randInt(rand, 11, 44);
      const exact = a + b;
      const estimate = Math.round(exact / 10) * 10;
      const options = shuffleWithCorrect(rand, String(estimate), uniqueDistractors(rand, estimate, Math.max(10, estimate - 20), estimate + 20, 3));
      return { skill_id: skillId, question: `${a} + ${b} is ongeveer ...?`, correct_answer: String(estimate), options, explanation: `${a} + ${b} = ${exact}, dat is ongeveer ${estimate}.`, type: "multiple_choice" };
    }
  }
  if (skillName.includes("Vormen") || skillName.includes("symmetrie")) {
    const shapes: Array<{ q: string; a: string; d: string[]; e: string }> = [
      { q: "Hoeveel hoeken heeft een driehoek?", a: "3", d: ["2", "4", "5"], e: "Een driehoek heeft 3 hoeken." },
      { q: "Hoeveel zijden heeft een vierkant?", a: "4", d: ["3", "5", "6"], e: "Een vierkant heeft 4 gelijke zijden." },
      { q: "Welke vorm heeft 4 gelijke zijden?", a: "vierkant", d: ["rechthoek", "driehoek", "cirkel"], e: "Een vierkant heeft 4 gelijke zijden." },
      { q: "Hoeveel hoeken heeft een cirkel?", a: "0", d: ["1", "2", "4"], e: "Een cirkel heeft geen hoeken." },
      { q: "Hoeveel zijden heeft een rechthoek?", a: "4", d: ["3", "5", "6"], e: "Een rechthoek heeft 4 zijden (2 lange en 2 korte)." },
      { q: "Welke vorm is rond?", a: "cirkel", d: ["vierkant", "driehoek", "rechthoek"], e: "Een cirkel is rond." },
      { q: "Hoeveel zijden heeft een zeshoek?", a: "6", d: ["4", "5", "8"], e: "Een zeshoek heeft 6 zijden." },
      { q: "Welke vorm heeft 3 zijden?", a: "driehoek", d: ["vierkant", "cirkel", "rechthoek"], e: "Een driehoek heeft 3 zijden." },
      { q: "Een vlinder is symmetrisch. Hoeveel lijnen van symmetrie heeft hij?", a: "1", d: ["0", "2", "4"], e: "Een vlinder heeft 1 lijn van symmetrie (in het midden)." },
      { q: "Welke letter is symmetrisch: A of F?", a: "A", d: ["F", "allebei", "geen van beide"], e: "De letter A heeft een lijn van symmetrie in het midden." },
    ];
    const item = shapes[randInt(rand, 0, shapes.length - 1)];
    const options = shuffleArray(rand, [item.a, ...item.d]);
    return { skill_id: skillId, question: item.q, correct_answer: item.a, options, explanation: item.e, type: "multiple_choice" };
  }
  if (skillName.includes("Tabellen") || skillName.includes("grafieken")) {
    return generateTabellenQuestion(rand, skillId);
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
    "Meervouden": [
      { q: "Wat is het meervoud van 'boek'?", a: "boeken", d: ["boeks", "boekken", "boek's"], e: "Boek → boeken (meervoud met -en)." },
      { q: "Wat is het meervoud van 'auto'?", a: "auto's", d: ["autos", "autoen", "auto'en"], e: "Auto → auto's (na een klinker komt -'s)." },
      { q: "Wat is het meervoud van 'tafel'?", a: "tafels", d: ["tafelen", "tafellen", "tafel's"], e: "Tafel → tafels (meervoud met -s)." },
      { q: "Wat is het meervoud van 'kat'?", a: "katten", d: ["kats", "katen", "kat's"], e: "Kat → katten (korte klank, dubbele medeklinker + en)." },
      { q: "Wat is het meervoud van 'foto'?", a: "foto's", d: ["fotos", "fotoen", "foto'en"], e: "Foto → foto's (na een klinker komt -'s)." },
      { q: "Wat is het meervoud van 'stoel'?", a: "stoelen", d: ["stoels", "stoellen", "stoel's"], e: "Stoel → stoelen (meervoud met -en)." },
      { q: "Wat is het meervoud van 'jongen'?", a: "jongens", d: ["jongenen", "jongenen", "jongen's"], e: "Jongen → jongens (meervoud met -s)." },
    ],
    "Samengestelde woorden": [
      { q: "Welk woord is samengesteld?", a: "zonnebloem", d: ["bloemen", "zonnig", "bloei"], e: "Zonnebloem = zon + bloem, twee woorden samen." },
      { q: "Welke twee woorden zitten in 'schooltas'?", a: "school + tas", d: ["scho + oltas", "schoo + ltas", "sch + ooltas"], e: "Schooltas = school + tas." },
      { q: "Welk woord is samengesteld?", a: "voetbal", d: ["voeten", "ballen", "trappen"], e: "Voetbal = voet + bal, twee woorden samen." },
      { q: "Welke twee woorden zitten in 'regenboog'?", a: "regen + boog", d: ["reg + enboog", "rege + nboog", "regenb + oog"], e: "Regenboog = regen + boog." },
      { q: "Welk woord is samengesteld?", a: "huisdeur", d: ["huizen", "deuren", "binnen"], e: "Huisdeur = huis + deur, twee woorden samen." },
      { q: "Welke twee woorden zitten in 'tandpasta'?", a: "tand + pasta", d: ["tan + dpasta", "tand + asta", "tandp + asta"], e: "Tandpasta = tand + pasta." },
    ],
    "Werkwoordspelling": [
      { q: "Ik loop. Jij ...?", a: "loopt", d: ["loop", "lopen", "loopen"], e: "Jij loopt. Stam (loop) + t." },
      { q: "Wij fietsen. Hij ...?", a: "fietst", d: ["fietsen", "fiets", "fietste"], e: "Hij fietst. Stam (fiets) + t." },
      { q: "Ik werk. Wij ...?", a: "werken", d: ["werkt", "werk", "werkken"], e: "Wij werken. Het hele werkwoord." },
      { q: "Hij leest. Ik ...?", a: "lees", d: ["leest", "lezen", "leezen"], e: "Ik lees. Bij 'ik' gebruik je de stam." },
      { q: "Ik ren. Jij ...?", a: "rent", d: ["ren", "rennen", "rend"], e: "Jij rent. Stam (ren) + t." },
      { q: "Zij tekent. Wij ...?", a: "tekenen", d: ["tekent", "teken", "tekenne"], e: "Wij tekenen. Het hele werkwoord." },
      { q: "Wij spelen. Hij ...?", a: "speelt", d: ["spelen", "speel", "speeld"], e: "Hij speelt. Stam (speel) + t." },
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

function generateTabellenQuestion(rand: () => number, skillId: string): { skill_id: string; question: string; correct_answer: string; options: string[]; explanation: string; type: string } {
  const names = ["Anna", "Ben", "Cas", "Daan", "Eva", "Fay", "Gijs", "Hanna"];
  const itemTypes = [
    { nl: "boeken", unit: "" },
    { nl: "stickers", unit: "" },
    { nl: "punten", unit: "" },
    { nl: "appels", unit: "" },
    { nl: "doelpunten", unit: "" },
  ];
  const picked = itemTypes[randInt(rand, 0, itemTypes.length - 1)];
  const count = 3;
  const usedNames: string[] = [];
  const values: number[] = [];
  for (let i = 0; i < count; i++) {
    let n: string;
    do { n = names[randInt(rand, 0, names.length - 1)]; } while (usedNames.includes(n));
    usedNames.push(n);
    values.push(randInt(rand, 2, 12));
  }
  const tableStr = usedNames.map((n, i) => `${n}: ${values[i]} ${picked.nl}`).join(", ");
  const variant = randInt(rand, 0, 2);
  if (variant === 0) {
    const maxVal = Math.max(...values);
    const maxIdx = values.indexOf(maxVal);
    const answer = usedNames[maxIdx];
    const options = shuffleArray(rand, usedNames);
    return { skill_id: skillId, question: `${tableStr}. Wie heeft de meeste ${picked.nl}?`, correct_answer: answer, options, explanation: `${answer} heeft ${maxVal} ${picked.nl}, dat is de meeste.`, type: "multiple_choice" };
  } else if (variant === 1) {
    const total = values.reduce((s, v) => s + v, 0);
    const options = shuffleWithCorrect(rand, String(total), uniqueDistractors(rand, total, Math.max(1, total - 5), total + 5, 3));
    return { skill_id: skillId, question: `${tableStr}. Hoeveel ${picked.nl} hebben ze samen?`, correct_answer: String(total), options, explanation: `${values.join(" + ")} = ${total}`, type: "multiple_choice" };
  } else {
    const diff = Math.abs(values[0] - values[1]);
    const options = shuffleWithCorrect(rand, String(diff), uniqueDistractors(rand, diff, Math.max(0, diff - 3), diff + 3, 3));
    return { skill_id: skillId, question: `${tableStr}. Hoeveel ${picked.nl} meer heeft ${values[0] >= values[1] ? usedNames[0] : usedNames[1]} dan ${values[0] >= values[1] ? usedNames[1] : usedNames[0]}?`, correct_answer: String(diff), options, explanation: `${Math.max(values[0], values[1])} - ${Math.min(values[0], values[1])} = ${diff}`, type: "multiple_choice" };
  }
}

function generateLezenQuestion(rand: () => number, skillId: string): { skill_id: string; question: string; correct_answer: string; options: string[]; explanation: string; type: string } {
  const passages: Array<{ text: string; q: string; a: string; d: string[]; e: string }> = [
    { text: "Tim gaat naar school. Hij pakt zijn tas en fiets. Onderweg ziet hij zijn vriend Sem. Samen fietsen ze naar school.", q: "Hoe gaat Tim naar school?", a: "Met de fiets", d: ["Lopend", "Met de bus", "Met de auto"], e: "Tim pakt zijn fiets en ze fietsen samen." },
    { text: "Lisa heeft een hond. De hond heet Boef. Elke dag gaat Lisa met Boef wandelen in het park. Boef vindt het leuk om met een bal te spelen.", q: "Waar wandelt Lisa met Boef?", a: "In het park", d: ["Op straat", "In het bos", "Op het strand"], e: "In de tekst staat: 'wandelen in het park'." },
    { text: "Het regent buiten. Mees kan niet buiten spelen. Hij pakt zijn puzzel en gaat aan tafel zitten. Na een uur is de puzzel klaar.", q: "Waarom kan Mees niet buiten spelen?", a: "Omdat het regent", d: ["Omdat hij ziek is", "Omdat het donker is", "Omdat hij straf heeft"], e: "In de tekst staat: 'Het regent buiten. Mees kan niet buiten spelen.'" },
    { text: "Oma bakt een taart. Ze gebruikt eieren, bloem en suiker. De taart moet een uur in de oven. Daarna mag iedereen een stukje.", q: "Wat gebruikt oma niet voor de taart?", a: "Boter", d: ["Eieren", "Bloem", "Suiker"], e: "Oma gebruikt eieren, bloem en suiker. Boter wordt niet genoemd." },
    { text: "De klas gaat op schoolreis naar de dierentuin. Ze zien leeuwen, olifanten en apen. De apen zijn het grappigst. Iedereen heeft een leuke dag.", q: "Welke dieren vindt de klas het grappigst?", a: "De apen", d: ["De leeuwen", "De olifanten", "De vogels"], e: "In de tekst staat: 'De apen zijn het grappigst.'" },
    { text: "Pim wil een boek lezen. Hij gaat naar de bibliotheek. Daar kiest hij een boek over ridders. Hij mag het boek drie weken houden.", q: "Waar haalt Pim zijn boek?", a: "De bibliotheek", d: ["De winkel", "School", "Van zijn vriend"], e: "In de tekst staat: 'Hij gaat naar de bibliotheek.'" },
    { text: "Sara heeft drie huisdieren: een kat, een konijn en een vis. De kat heet Muis. Het konijn heet Flop. De vis heeft nog geen naam.", q: "Welk huisdier heeft geen naam?", a: "De vis", d: ["De kat", "Het konijn", "Ze hebben allemaal een naam"], e: "In de tekst staat: 'De vis heeft nog geen naam.'" },
    { text: "Het is winter. Er ligt sneeuw in de tuin. Jan en Kees maken een sneeuwpop. Ze geven hem een wortel als neus en twee stenen als ogen.", q: "Wat gebruiken Jan en Kees als neus?", a: "Een wortel", d: ["Een steen", "Een tak", "Een knoop"], e: "In de tekst staat: 'een wortel als neus'." },
    { text: "Nina doet mee aan een hardloopwedstrijd. Ze oefent elke dag na school. Op de dag van de wedstrijd wordt ze derde. Ze is heel trots.", q: "Hoeveelste wordt Nina?", a: "Derde", d: ["Eerste", "Tweede", "Vierde"], e: "In de tekst staat: 'wordt ze derde'." },
    { text: "De familie gaat op vakantie naar Frankrijk. Ze rijden met de auto. De reis duurt acht uur. Onderweg stoppen ze twee keer om te eten.", q: "Hoe lang duurt de reis?", a: "Acht uur", d: ["Twee uur", "Vijf uur", "Tien uur"], e: "In de tekst staat: 'De reis duurt acht uur.'" },
  ];
  const p = passages[randInt(rand, 0, passages.length - 1)];
  const options = shuffleArray(rand, [p.a, ...p.d]);
  return { skill_id: skillId, question: `${p.text}\n\n${p.q}`, correct_answer: p.a, options, explanation: p.e, type: "multiple_choice" };
}

function generateWoordenschatQuestion(rand: () => number, skillId: string): { skill_id: string; question: string; correct_answer: string; options: string[]; explanation: string; type: string } {
  const items: Array<{ q: string; a: string; d: string[]; e: string }> = [
    { q: "Wat betekent 'vrolijk'?", a: "blij", d: ["boos", "verdrietig", "bang"], e: "Vrolijk betekent blij of gelukkig." },
    { q: "Wat is het tegenovergestelde van 'groot'?", a: "klein", d: ["lang", "breed", "dik"], e: "Het tegenovergestelde van groot is klein." },
    { q: "Welk woord past? De zon ... helder.", a: "schijnt", d: ["regent", "waait", "sneeuwt"], e: "De zon schijnt helder." },
    { q: "Wat betekent 'moedig'?", a: "dapper", d: ["bang", "boos", "slim"], e: "Moedig betekent dapper, niet bang." },
    { q: "Wat is het tegenovergestelde van 'snel'?", a: "langzaam", d: ["kort", "stil", "licht"], e: "Het tegenovergestelde van snel is langzaam." },
    { q: "Welk woord past? Het kind ... hard omdat het pijn heeft.", a: "huilt", d: ["lacht", "zingt", "slaapt"], e: "Het kind huilt van de pijn." },
    { q: "Wat betekent 'enorm'?", a: "heel groot", d: ["heel klein", "heel snel", "heel mooi"], e: "Enorm betekent heel erg groot." },
    { q: "Wat is het tegenovergestelde van 'licht'?", a: "donker", d: ["warm", "droog", "stil"], e: "Het tegenovergestelde van licht is donker." },
    { q: "Welk woord past? De vogel ... in de lucht.", a: "vliegt", d: ["zwemt", "kruipt", "graaft"], e: "Een vogel vliegt in de lucht." },
    { q: "Wat betekent 'verdrietig'?", a: "niet blij", d: ["heel blij", "heel boos", "heel moe"], e: "Verdrietig betekent niet blij, bedroefd." },
    { q: "Wat is het tegenovergestelde van 'nat'?", a: "droog", d: ["koud", "warm", "hard"], e: "Het tegenovergestelde van nat is droog." },
    { q: "Welk woord betekent hetzelfde als 'blij'?", a: "vrolijk", d: ["boos", "moe", "bang"], e: "Vrolijk is een synoniem van blij." },
  ];
  const item = items[randInt(rand, 0, items.length - 1)];
  const options = shuffleArray(rand, [item.a, ...item.d]);
  return { skill_id: skillId, question: item.q, correct_answer: item.a, options, explanation: item.e, type: "multiple_choice" };
}

function generateVerbandenQuestion(rand: () => number, skillId: string, skillName: string): { skill_id: string; question: string; correct_answer: string; options: string[]; explanation: string; type: string } {
  if (skillName.includes("Tabellen") || skillName.includes("grafieken")) {
    return generateTabellenQuestion(rand, skillId);
  }
  return generateTabellenQuestion(rand, skillId);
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
