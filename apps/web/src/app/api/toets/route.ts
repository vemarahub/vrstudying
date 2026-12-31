import { getDb } from "@/lib/db";
import { apiViewer, getOwnedChild } from "@/lib/session";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const viewer = await apiViewer();
  if (viewer instanceof NextResponse) return viewer;

  const body = await request.json();
  const { child_id, exam_number = 1 } = body;
  if (!child_id) {
    return NextResponse.json({ error: "child_id required" }, { status: 400 });
  }

  const sql = getDb();

  const owned = await getOwnedChild(child_id, viewer.familyId);
  if (!owned) {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }
  const child = [owned];

  const skills = await sql`
    SELECT s.id, s.name_nl, s.domain_id, d.name_nl as domain_name_nl
    FROM skill s
    JOIN domain d ON d.id = s.domain_id
    WHERE s.groep = ${child[0].groep}
    ORDER BY s.sort_order
  `;

  const session = await sql`
    INSERT INTO session (child_id) VALUES (${child_id}) RETURNING id
  `;

  const DOMAIN_WEIGHTS: Record<string, number> = {
    getallen: 10,
    meten: 6,
    verbanden: 2,
    spelling: 10,
    lezen: 8,
    woordenschat: 4,
  };

  const SECTION_ORDER = ["getallen", "meten", "verbanden", "spelling", "lezen", "woordenschat"];
  const SECTION_LABELS: Record<string, string> = {
    getallen: "Rekenen",
    meten: "Rekenen",
    verbanden: "Rekenen",
    spelling: "Spelling",
    lezen: "Begrijpend lezen",
    woordenschat: "Woordenschat",
  };

  const byDomain: Record<string, typeof skills> = {};
  for (const s of skills) {
    if (!byDomain[s.domain_id]) byDomain[s.domain_id] = [];
    byDomain[s.domain_id].push(s);
  }

  const baseSeed = (exam_number * 999983) ^ 0xcafebabe;
  const usedQuestions = new Set<string>();
  const allItems: Array<Record<string, unknown>> = [];

  interface SectionDef {
    name: string;
    start_index: number;
    count: number;
  }
  const sections: SectionDef[] = [];
  let prevLabel = "";

  for (const domainId of SECTION_ORDER) {
    const domainSkills = byDomain[domainId] || [];
    if (domainSkills.length === 0) continue;
    const target = DOMAIN_WEIGHTS[domainId] || 2;
    const sectionLabel = SECTION_LABELS[domainId];

    if (sectionLabel !== prevLabel) {
      sections.push({ name: sectionLabel, start_index: allItems.length, count: 0 });
      prevLabel = sectionLabel;
    }

    const sectionItems: Array<Record<string, unknown>> = [];
    let attempt = 0;
    while (sectionItems.length < target && attempt < target * 10) {
      const skillIdx = attempt % domainSkills.length;
      const skill = domainSkills[skillIdx];
      const seed = baseSeed * 31 + allItems.length * 7919 + sectionItems.length * 104729 + attempt * 6271;
      const q = generateQuestion(skill, seed);
      const key = q.question;
      if (!usedQuestions.has(key)) {
        usedQuestions.add(key);
        sectionItems.push({
          ...q,
          skill_name: skill.name_nl,
          domain_name: skill.domain_name_nl,
          domain_id: skill.domain_id,
          section: sectionLabel,
        });
      }
      attempt++;
    }

    const rand = seededRandom(baseSeed + allItems.length);
    for (let i = sectionItems.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [sectionItems[i], sectionItems[j]] = [sectionItems[j], sectionItems[i]];
    }

    allItems.push(...sectionItems);
    sections[sections.length - 1].count += sectionItems.length;
  }

  return NextResponse.json({
    session_id: session[0].id,
    exam_number,
    items: allItems,
    sections,
  });
}

// --- generators ---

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

type QResult = {
  skill_id: string;
  question: string;
  correct_answer: string;
  options: string[];
  explanation: string;
  type: string;
  passage?: string;
};

function generateQuestion(skill: Record<string, string>, seed: number): QResult {
  const rand = seededRandom(seed);
  const name = skill.name_nl;
  const id = skill.id;
  const domain = skill.domain_id;

  if (domain === "spelling") return generateSpelling(rand, id, name);
  if (domain === "lezen") return generateLezen(rand, id);
  if (domain === "woordenschat") return generateWoordenschat(rand, id);
  if (domain === "verbanden") return generateVerbanden(rand, id);
  return generateRekenen(rand, id, name);
}

function generateRekenen(rand: () => number, skillId: string, name: string): QResult {
  if (name.includes("Getallen")) {
    const variant = randInt(rand, 0, 2);
    if (variant === 0) {
      const num = randInt(rand, 10, 99);
      const tens = Math.floor(num / 10);
      return mc(skillId, `Hoeveel tientallen heeft ${num}?`, String(tens), uniqueDistractors(rand, tens, 0, 9, 3), `${num} = ${tens} tientallen en ${num % 10} eenheden.`, rand);
    } else if (variant === 1) {
      const a = randInt(rand, 10, 99);
      let b = randInt(rand, 10, 99);
      while (b === a) b = randInt(rand, 10, 99);
      const big = Math.max(a, b);
      return { skill_id: skillId, question: `Welk getal is groter: ${a} of ${b}?`, correct_answer: String(big), options: [String(a), String(b)], explanation: `${big} is groter.`, type: "multiple_choice" };
    } else {
      const t = randInt(rand, 1, 9);
      const o = randInt(rand, 0, 9);
      const ans = t * 10 + o;
      return mc(skillId, `${t} tientallen en ${o} eenheden. Welk getal is dat?`, String(ans), uniqueDistractors(rand, ans, 10, 99, 3), `${t} tientallen en ${o} eenheden = ${ans}.`, rand);
    }
  }
  if (name.includes("Optellen") || name.includes("aftrekken")) {
    if (rand() > 0.5) {
      const a = randInt(rand, 10, 60);
      const b = randInt(rand, 5, 99 - a);
      const ans = a + b;
      return mc(skillId, `${a} + ${b} = ?`, String(ans), uniqueDistractors(rand, ans, Math.max(0, ans - 10), ans + 10, 3), `${a} + ${b} = ${ans}`, rand);
    }
    const ans = randInt(rand, 1, 50);
    const b = randInt(rand, 5, 40);
    const a = ans + b;
    return mc(skillId, `${a} - ${b} = ?`, String(ans), uniqueDistractors(rand, ans, Math.max(0, ans - 10), ans + 10, 3), `${a} - ${b} = ${ans}`, rand);
  }
  if (name.includes("Tafels") || name.includes("tafels")) {
    const tables = [1, 2, 3, 4, 5, 10];
    const t = tables[randInt(rand, 0, tables.length - 1)];
    const m = randInt(rand, 1, 10);
    const ans = t * m;
    return mc(skillId, `${t} × ${m} = ?`, String(ans), uniqueDistractors(rand, ans, Math.max(1, ans - 5), ans + 5, 3), `${t} × ${m} = ${ans}`, rand);
  }
  if (name.includes("Delen")) {
    const divisor = [2, 3, 4, 5, 10][randInt(rand, 0, 4)];
    const quotient = randInt(rand, 1, 10);
    const dividend = divisor * quotient;
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      return mc(skillId, `${dividend} ÷ ${divisor} = ?`, String(quotient), uniqueDistractors(rand, quotient, Math.max(1, quotient - 3), quotient + 3, 3), `${dividend} ÷ ${divisor} = ${quotient}`, rand);
    }
    const items = ["snoepjes", "stickers", "koekjes", "knikkers"][randInt(rand, 0, 3)];
    const kids = divisor;
    return mc(skillId, `${dividend} ${items} verdelen over ${kids} kinderen. Hoeveel krijgt elk kind?`, String(quotient), uniqueDistractors(rand, quotient, Math.max(1, quotient - 3), quotient + 3, 3), `${dividend} ÷ ${kids} = ${quotient}`, rand);
  }
  if (name.includes("Reeksen") || name.includes("patronen")) {
    const step = [2, 3, 5, 10][randInt(rand, 0, 3)];
    const start = randInt(rand, 1, 5) * step;
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const ans = start + 4 * step;
    return mc(skillId, `${seq.join(", ")}, ... Welk getal komt daarna?`, String(ans), uniqueDistractors(rand, ans, Math.max(1, ans - step * 2), ans + step * 2, 3), `De reeks telt steeds ${step} erbij. ${seq[3]} + ${step} = ${ans}.`, rand);
  }
  if (name.includes("Schatten") || name.includes("afronden")) {
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      const num = randInt(rand, 11, 89);
      const rounded = Math.round(num / 10) * 10;
      const opts = [rounded - 10, rounded, rounded + 10].filter((x) => x >= 0 && x <= 100);
      const distractors = opts.filter((x) => x !== rounded).map(String);
      return mc(skillId, `Rond ${num} af naar het dichtstbijzijnde tiental.`, String(rounded), distractors, `${num} afgerond is ${rounded}.`, rand);
    }
    const a = randInt(rand, 20, 50);
    const b = randInt(rand, 15, 45);
    const exact = a + b;
    const approx = Math.round(exact / 10) * 10;
    return mc(skillId, `Ongeveer hoeveel is ${a} + ${b}?`, String(approx), uniqueDistractors(rand, approx, approx - 20, approx + 20, 3), `${a} + ${b} = ${exact}, dat is ongeveer ${approx}.`, rand);
  }
  if (name.includes("Meter") || name.includes("centimeter")) {
    const m = randInt(rand, 1, 5);
    const cm = randInt(rand, 0, 99);
    const total = m * 100 + cm;
    return mc(skillId, `${m} meter en ${cm} cm. Hoeveel cm in totaal?`, String(total), uniqueDistractors(rand, total, total - 50, total + 50, 3), `${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${total} cm.`, rand);
  }
  if (name.includes("Kilogram")) {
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
    const ia = randInt(rand, 0, things.length - 1);
    let ib = randInt(rand, 0, things.length - 1);
    while (ib === ia) ib = randInt(rand, 0, things.length - 1);
    const heavier = things[ia].kg >= things[ib].kg ? things[ia] : things[ib];
    return { skill_id: skillId, question: `Wat is zwaarder: ${things[ia].name} of ${things[ib].name}?`, correct_answer: heavier.name, options: [things[ia].name, things[ib].name], explanation: `${heavier.name[0].toUpperCase() + heavier.name.slice(1)} is zwaarder.`, type: "multiple_choice" };
  }
  if (name.includes("uren") || name.includes("Halve")) {
    const hour = randInt(rand, 1, 12);
    const mins = [0, 15, 30, 45][randInt(rand, 0, 3)];
    const names: Record<number, string> = { 0: `${hour} uur`, 15: `kwart over ${hour}`, 30: `half ${hour === 12 ? 1 : hour + 1}`, 45: `kwart voor ${hour === 12 ? 1 : hour + 1}` };
    const correct = names[mins];
    const distractors = Object.values(names).filter((n) => n !== correct);
    return { skill_id: skillId, question: `De klok wijst ${hour}:${String(mins).padStart(2, "0")} aan. Hoe laat is het?`, correct_answer: correct, options: shuffleArray(rand, [correct, ...distractors]), explanation: `${hour}:${String(mins).padStart(2, "0")} is ${correct}.`, type: "multiple_choice" };
  }
  if (name.includes("Geld") || name.includes("geld")) {
    const price = randInt(rand, 5, 40);
    const paid = randInt(rand, price + 1, Math.min(price + 30, 100));
    const change = paid - price;
    return mc(skillId, `Iets kost €${price}. Je betaalt €${paid}. Hoeveel wisselgeld?`, String(change), uniqueDistractors(rand, change, Math.max(1, change - 5), change + 5, 3), `€${paid} - €${price} = €${change}`, rand);
  }
  if (name.includes("Vormen") || name.includes("symmetrie")) {
    const shapes = [
      { name: "een driehoek", sides: 3, corners: 3 },
      { name: "een vierkant", sides: 4, corners: 4 },
      { name: "een rechthoek", sides: 4, corners: 4 },
      { name: "een cirkel", sides: 0, corners: 0 },
      { name: "een zeshoek", sides: 6, corners: 6 },
      { name: "een vijfhoek", sides: 5, corners: 5 },
    ];
    const variant = randInt(rand, 0, 1);
    if (variant === 0) {
      const shape = shapes[randInt(rand, 0, shapes.length - 1)];
      if (shape.sides === 0) {
        return { skill_id: skillId, question: `Hoeveel hoeken heeft ${shape.name}?`, correct_answer: "0", options: shuffleArray(rand, ["0", "1", "2", "4"]), explanation: `${shape.name[0].toUpperCase() + shape.name.slice(1)} heeft geen hoeken.`, type: "multiple_choice" };
      }
      return mc(skillId, `Hoeveel zijden heeft ${shape.name}?`, String(shape.sides), uniqueDistractors(rand, shape.sides, Math.max(0, shape.sides - 2), shape.sides + 2, 3), `${shape.name[0].toUpperCase() + shape.name.slice(1)} heeft ${shape.sides} zijden.`, rand);
    }
    const symItems = [
      { q: "Welke vorm is altijd symmetrisch?", a: "een vierkant", d: ["een rechthoek met ongelijke zijden", "een driehoek", "geen van deze"], e: "Een vierkant heeft 4 symmetrielijnen." },
      { q: "Een vlinder is symmetrisch. Wat betekent dat?", a: "Beide helften zijn hetzelfde", d: ["Hij kan vliegen", "Hij is rond", "Hij heeft 4 vleugels"], e: "Symmetrisch betekent dat beide helften spiegelbeelden zijn." },
    ];
    const item = symItems[randInt(rand, 0, symItems.length - 1)];
    return { skill_id: skillId, question: item.q, correct_answer: item.a, options: shuffleArray(rand, [item.a, ...item.d]), explanation: item.e, type: "multiple_choice" };
  }
  // fallback
  const a = randInt(rand, 1, 20);
  const b = randInt(rand, 1, 20);
  const ans = a + b;
  return mc(skillId, `${a} + ${b} = ?`, String(ans), uniqueDistractors(rand, ans, Math.max(1, ans - 5), ans + 5, 3), `${a} + ${b} = ${ans}`, rand);
}

function mc(skillId: string, question: string, correct: string, distractors: string[], explanation: string, rand: () => number): QResult {
  return { skill_id: skillId, question, correct_answer: correct, options: shuffleWithCorrect(rand, correct, distractors), explanation, type: "multiple_choice" };
}

function generateSpelling(rand: () => number, skillId: string, name: string): QResult {
  const pools: Record<string, Array<{ q: string; a: string; d: string[]; e: string }>> = {
    "Korte en lange klanken": [
      { q: "Welk woord heeft een lange klank?", a: "maan", d: ["man", "mat", "mas"], e: "Maan heeft een lange 'aa' klank." },
      { q: "Welk woord heeft een korte klank?", a: "bos", d: ["boos", "boom", "boot"], e: "Bos heeft een korte 'o' klank." },
      { q: "Welk woord heeft een lange klank?", a: "beet", d: ["bed", "bek", "bes"], e: "Beet heeft een lange 'ee' klank." },
      { q: "Welk woord heeft een korte klank?", a: "mus", d: ["muur", "muis", "moes"], e: "Mus heeft een korte 'u' klank." },
      { q: "Welk woord heeft een lange klank?", a: "roos", d: ["rok", "rot", "rom"], e: "Roos heeft een lange 'oo' klank." },
      { q: "Welk woord heeft een korte klank?", a: "pit", d: ["piep", "piet", "pier"], e: "Pit heeft een korte 'i' klank." },
    ],
    "-eer, -oor, -eur": [
      { q: "Welk woord eindigt op -eer?", a: "beer", d: ["boor", "beur", "baar"], e: "Beer eindigt op -eer." },
      { q: "De ... is open.", a: "deur", d: ["deer", "door", "dur"], e: "Deur eindigt op -eur." },
      { q: "Welk woord eindigt op -oor?", a: "voor", d: ["veer", "veur", "ver"], e: "Voor eindigt op -oor." },
      { q: "Welk woord eindigt op -eur?", a: "kleur", d: ["kleer", "kloor", "klar"], e: "Kleur eindigt op -eur." },
    ],
    "-aai, -ooi, -oei": [
      { q: "Welk woord eindigt op -ooi?", a: "mooi", d: ["maai", "moei", "moi"], e: "Mooi eindigt op -ooi." },
      { q: "Welk woord eindigt op -aai?", a: "draai", d: ["drooi", "droei", "droi"], e: "Draai eindigt op -aai." },
      { q: "De plant begint te ...?", a: "groeien", d: ["graaien", "grooien", "groien"], e: "Groeien — met -oei." },
      { q: "Welk woord eindigt op -ooi?", a: "kooi", d: ["kaai", "koei", "koi"], e: "Kooi eindigt op -ooi." },
    ],
    "ei en ij": [
      { q: "Ik heb p...n.", a: "pijn", d: ["pein", "pien", "piijn"], e: "Pijn met ij." },
      { q: "Het ... is rond.", a: "ei", d: ["ij", "eij", "iei"], e: "Ei met ei." },
      { q: "Welk woord schrijf je met ei?", a: "klein", d: ["klijn", "klijne", "klien"], e: "Klein met ei." },
      { q: "Welk woord schrijf je met ij?", a: "vrij", d: ["vrei", "vreij", "vri"], e: "Vrij met ij." },
    ],
    "-d en -t": [
      { q: "Wat is juist: hond of hont?", a: "hond", d: ["hont"], e: "Honden → je hoort d, dus hond." },
      { q: "Wat is juist: paard of paart?", a: "paard", d: ["paart"], e: "Paarden → je hoort d." },
      { q: "Wat is juist: boot of bood?", a: "boot", d: ["bood"], e: "Boten → je hoort t, dus boot." },
      { q: "Wat is juist: brood of broot?", a: "brood", d: ["broot"], e: "Broden → je hoort d." },
    ],
    "Verkleinwoorden": [
      { q: "Verkleinwoord van 'huis'?", a: "huisje", d: ["huistje", "huispje", "huisetje"], e: "Na s komt -je." },
      { q: "Verkleinwoord van 'boom'?", a: "boompje", d: ["boomje", "boomtje", "boometje"], e: "Na m komt -pje." },
      { q: "Verkleinwoord van 'ring'?", a: "ringetje", d: ["ringje", "ringtje", "ringpje"], e: "Na ng komt -etje." },
      { q: "Verkleinwoord van 'bal'?", a: "balletje", d: ["balje", "baltje", "balpje"], e: "Na l komt -letje." },
    ],
    "Open en gesloten": [
      { q: "Is 'ma-ken' open of gesloten?", a: "open (klinker)", d: ["gesloten"], e: "Ma- eindigt op klinker 'a'." },
      { q: "Is 'man-den' open of gesloten?", a: "gesloten (medeklinker)", d: ["open"], e: "Man- eindigt op medeklinker 'n'." },
      { q: "Is 'lo-pen' open of gesloten?", a: "open (klinker)", d: ["gesloten"], e: "Lo- eindigt op klinker 'o'." },
      { q: "Is 'kat-ten' open of gesloten?", a: "gesloten (medeklinker)", d: ["open"], e: "Kat- eindigt op medeklinker 't'." },
    ],
    "Meervouden": [
      { q: "Wat is het meervoud van 'boek'?", a: "boeken", d: ["boeks", "boek's", "boekken"], e: "Boek → boeken (met -en)." },
      { q: "Wat is het meervoud van 'tafel'?", a: "tafels", d: ["tafelen", "tafel's", "tafellen"], e: "Tafel → tafels (met -s)." },
      { q: "Wat is het meervoud van 'auto'?", a: "auto's", d: ["autos", "autoen", "autoën"], e: "Auto → auto's (met -'s na klinker)." },
      { q: "Wat is het meervoud van 'kat'?", a: "katten", d: ["kats", "kat's", "katen"], e: "Kat → katten (dubbel t + -en)." },
      { q: "Wat is het meervoud van 'stoel'?", a: "stoelen", d: ["stoels", "stoel's", "stoellen"], e: "Stoel → stoelen (met -en)." },
    ],
    "Samengestelde woorden": [
      { q: "Welk woord is samengesteld?", a: "zonnebloem", d: ["bloemen", "zonnig", "bloeien"], e: "Zonnebloem = zon + bloem." },
      { q: "Welk woord is samengesteld?", a: "voetbal", d: ["voeten", "ballen", "sporten"], e: "Voetbal = voet + bal." },
      { q: "Wat betekent 'schooltas'?", a: "een tas voor school", d: ["een school vol tassen", "een grote school", "een tas in een school"], e: "Schooltas = school + tas." },
      { q: "Welk woord is samengesteld?", a: "pannenkoek", d: ["pannen", "koeken", "bakken"], e: "Pannenkoek = pan + koek." },
      { q: "Maak een samengesteld woord: regen + jas = ?", a: "regenjas", d: ["jasregen", "regenjasen", "regentjas"], e: "Regen + jas = regenjas." },
    ],
    "Werkwoordspelling": [
      { q: "Ik loop. Jij ...?", a: "loopt", d: ["loop", "loopen", "loopd"], e: "Jij loopt (stam + t)." },
      { q: "Ik fiets. Jij ...?", a: "fietst", d: ["fiets", "fietsen", "fietsd"], e: "Jij fietst (stam + t)." },
      { q: "Ik werk. Hij ...?", a: "werkt", d: ["werk", "werken", "werkd"], e: "Hij werkt (stam + t)." },
      { q: "Ik maak. Jij ...?", a: "maakt", d: ["maak", "maken", "maakd"], e: "Jij maakt (stam + t)." },
      { q: "Ik lees. Zij ...?", a: "leest", d: ["lees", "lezen", "leesd"], e: "Zij leest (stam + t)." },
    ],
  };

  let items: Array<{ q: string; a: string; d: string[]; e: string }> = [];
  for (const [key, value] of Object.entries(pools)) {
    if (name.includes(key) || name.toLowerCase().includes(key.toLowerCase())) {
      items = value;
      break;
    }
  }
  if (items.length === 0) items = Object.values(pools).flat();

  const item = items[randInt(rand, 0, items.length - 1)];
  return { skill_id: skillId, question: item.q, correct_answer: item.a, options: shuffleArray(rand, [item.a, ...item.d]), explanation: item.e, type: "multiple_choice" };
}

function generateLezen(rand: () => number, skillId: string): QResult {
  const passages = [
    {
      text: "Lisa gaat met haar moeder naar de markt. Ze kopen appels en brood. Daarna gaan ze naar de speeltuin. Lisa vindt de glijbaan het leukst.",
      questions: [
        { q: "Waar gaan Lisa en haar moeder eerst naartoe?", a: "naar de markt", d: ["naar de speeltuin", "naar school", "naar huis"], e: "Ze gaan eerst naar de markt." },
        { q: "Wat koopt Lisa op de markt?", a: "appels en brood", d: ["kaas en melk", "snoep", "bloemen"], e: "Ze kopen appels en brood." },
        { q: "Wat vindt Lisa het leukst in de speeltuin?", a: "de glijbaan", d: ["de schommel", "het klimrek", "de zandbak"], e: "Lisa vindt de glijbaan het leukst." },
      ],
    },
    {
      text: "Het regent buiten. Tom mag niet naar buiten. Hij pakt zijn boek en gaat lezen op de bank. Zijn kat komt naast hem liggen. Na een uur schijnt de zon weer.",
      questions: [
        { q: "Waarom mag Tom niet naar buiten?", a: "het regent", d: ["hij is ziek", "het is donker", "hij moet leren"], e: "Het regent buiten." },
        { q: "Wat doet Tom binnen?", a: "lezen op de bank", d: ["televisie kijken", "tekenen", "slapen"], e: "Hij pakt zijn boek en gaat lezen." },
        { q: "Wie komt naast Tom liggen?", a: "zijn kat", d: ["zijn hond", "zijn broer", "zijn moeder"], e: "Zijn kat komt naast hem liggen." },
      ],
    },
    {
      text: "In de klas vertelt juf Marieke over dieren in het bos. Er leven herten, vossen en konijnen. De kinderen mogen een tekening maken. Sam tekent een groot hert met een gewei.",
      questions: [
        { q: "Waar vertelt juf Marieke over?", a: "dieren in het bos", d: ["dieren in de zee", "planten in de tuin", "het weer"], e: "Juf Marieke vertelt over dieren in het bos." },
        { q: "Welke dieren leven in het bos?", a: "herten, vossen en konijnen", d: ["katten en honden", "vissen en krabben", "vogels en vlinders"], e: "Er leven herten, vossen en konijnen." },
        { q: "Wat tekent Sam?", a: "een hert met een gewei", d: ["een vos", "een konijn", "een boom"], e: "Sam tekent een groot hert met een gewei." },
      ],
    },
    {
      text: "Emma is jarig. Ze wordt 8 jaar. Haar oma komt langs met een cadeau. Het is een mooi dagboek met een slotje. Emma is er heel blij mee.",
      questions: [
        { q: "Hoe oud wordt Emma?", a: "8 jaar", d: ["7 jaar", "9 jaar", "10 jaar"], e: "Ze wordt 8 jaar." },
        { q: "Wie brengt een cadeau?", a: "haar oma", d: ["haar juf", "haar vriendin", "haar buurman"], e: "Haar oma komt langs met een cadeau." },
        { q: "Wat krijgt Emma?", a: "een dagboek met een slotje", d: ["een pop", "een boek", "een spelletje"], e: "Het is een mooi dagboek met een slotje." },
      ],
    },
    {
      text: "De klas gaat op schoolreis naar de kinderboerderij. Ze mogen de geiten voeren. Piet geeft een wortel aan een konijn. De boer laat een pasgeboren lammetje zien.",
      questions: [
        { q: "Waar gaat de klas naartoe?", a: "de kinderboerderij", d: ["het museum", "het zwembad", "het park"], e: "Ze gaan naar de kinderboerderij." },
        { q: "Wat geeft Piet aan het konijn?", a: "een wortel", d: ["een appel", "brood", "sla"], e: "Piet geeft een wortel aan een konijn." },
        { q: "Wat laat de boer zien?", a: "een pasgeboren lammetje", d: ["een koe", "een paard", "een kip"], e: "De boer laat een pasgeboren lammetje zien." },
      ],
    },
    {
      text: "Het is winter. Buiten ligt sneeuw. Mila en haar broer maken een sneeuwpop. Ze gebruiken een wortel voor de neus en steentjes voor de ogen. Mama maakt warme chocolademelk.",
      questions: [
        { q: "Welk seizoen is het?", a: "winter", d: ["zomer", "herfst", "lente"], e: "Het is winter." },
        { q: "Wat gebruiken ze voor de neus?", a: "een wortel", d: ["een takje", "een steen", "een knoop"], e: "Ze gebruiken een wortel voor de neus." },
        { q: "Wat maakt mama?", a: "warme chocolademelk", d: ["soep", "thee", "pannenkoeken"], e: "Mama maakt warme chocolademelk." },
      ],
    },
  ];

  const passage = passages[randInt(rand, 0, passages.length - 1)];
  const questionItem = passage.questions[randInt(rand, 0, passage.questions.length - 1)];

  return {
    skill_id: skillId,
    question: questionItem.q,
    correct_answer: questionItem.a,
    options: shuffleArray(rand, [questionItem.a, ...questionItem.d]),
    explanation: questionItem.e,
    type: "reading_comprehension",
    passage: passage.text,
  };
}

function generateWoordenschat(rand: () => number, skillId: string): QResult {
  const items = [
    { q: "Wat betekent 'vrolijk'?", a: "blij", d: ["boos", "moe", "bang"], e: "Vrolijk = blij, opgewekt." },
    { q: "Wat is het tegenovergestelde van 'groot'?", a: "klein", d: ["breed", "lang", "dik"], e: "Het tegenovergestelde van groot is klein." },
    { q: "Wat betekent 'verdrietig'?", a: "niet blij, treurig", d: ["boos", "moe", "bang"], e: "Verdrietig = niet blij, treurig." },
    { q: "Wat is een ander woord voor 'mooi'?", a: "knap", d: ["lelijk", "groot", "snel"], e: "Mooi = knap, fraai." },
    { q: "Wat betekent 'dapper'?", a: "moedig, niet bang", d: ["sterk", "snel", "slim"], e: "Dapper = moedig." },
    { q: "Wat is het tegenovergestelde van 'warm'?", a: "koud", d: ["heet", "lauw", "nat"], e: "Het tegenovergestelde van warm is koud." },
    { q: "Wat betekent 'enorm'?", a: "heel erg groot", d: ["heel erg klein", "heel erg snel", "heel erg licht"], e: "Enorm = heel erg groot." },
    { q: "Wat is een ander woord voor 'rennen'?", a: "hardlopen", d: ["wandelen", "kruipen", "springen"], e: "Rennen = hardlopen." },
    { q: "Wat betekent 'fluisteren'?", a: "heel zacht praten", d: ["heel hard praten", "zingen", "roepen"], e: "Fluisteren = heel zacht praten." },
    { q: "Wat is het tegenovergestelde van 'dik'?", a: "dun", d: ["breed", "lang", "groot"], e: "Het tegenovergestelde van dik is dun." },
    { q: "Wat betekent 'glibberig'?", a: "glad en nat", d: ["droog", "hard", "zacht"], e: "Glibberig = glad en nat, je kunt erop uitglijden." },
    { q: "Wat is een ander woord voor 'beginnen'?", a: "starten", d: ["stoppen", "wachten", "dromen"], e: "Beginnen = starten." },
  ];

  const item = items[randInt(rand, 0, items.length - 1)];
  return { skill_id: skillId, question: item.q, correct_answer: item.a, options: shuffleArray(rand, [item.a, ...item.d]), explanation: item.e, type: "multiple_choice" };
}

function generateVerbanden(rand: () => number, skillId: string): QResult {
  const tables = [
    {
      title: "Favoriete sport van groep 4",
      data: [
        { label: "Voetbal", value: 8 },
        { label: "Zwemmen", value: 5 },
        { label: "Turnen", value: 3 },
        { label: "Hockey", value: 4 },
      ],
      questions: [
        { q: "Welke sport is het populairst?", a: "Voetbal", d: ["Zwemmen", "Hockey", "Turnen"], e: "Voetbal heeft 8, dat is het meest." },
        { q: "Hoeveel kinderen kozen zwemmen?", a: "5", d: ["3", "8", "4"], e: "Zwemmen heeft 5." },
        { q: "Hoeveel kinderen kozen turnen of hockey samen?", a: "7", d: ["5", "8", "3"], e: "3 + 4 = 7." },
      ],
    },
    {
      title: "Huisdieren in de klas",
      data: [
        { label: "Hond", value: 6 },
        { label: "Kat", value: 7 },
        { label: "Konijn", value: 3 },
        { label: "Vis", value: 4 },
      ],
      questions: [
        { q: "Welk huisdier heeft de klas het meest?", a: "Kat", d: ["Hond", "Konijn", "Vis"], e: "Kat heeft 7, dat is het meest." },
        { q: "Hoeveel kinderen hebben een hond?", a: "6", d: ["7", "3", "4"], e: "Hond heeft 6." },
        { q: "Hoeveel meer katten dan konijnen?", a: "4", d: ["3", "5", "7"], e: "7 - 3 = 4." },
      ],
    },
    {
      title: "Weer deze week",
      data: [
        { label: "Zon", value: 3 },
        { label: "Regen", value: 2 },
        { label: "Bewolkt", value: 2 },
      ],
      questions: [
        { q: "Hoeveel dagen was het zonnig?", a: "3", d: ["2", "5", "7"], e: "Zon = 3 dagen." },
        { q: "Hoeveel dagen was het geen zon?", a: "4", d: ["2", "3", "5"], e: "Regen (2) + bewolkt (2) = 4." },
      ],
    },
  ];

  const table = tables[randInt(rand, 0, tables.length - 1)];
  const qi = table.questions[randInt(rand, 0, table.questions.length - 1)];

  const tableText = `${table.title}:\n${table.data.map((r) => `  ${r.label}: ${r.value}`).join("\n")}`;

  return {
    skill_id: skillId,
    question: qi.q,
    correct_answer: qi.a,
    options: shuffleArray(rand, [qi.a, ...qi.d]),
    explanation: qi.e,
    type: "table_question",
    passage: tableText,
  };
}
