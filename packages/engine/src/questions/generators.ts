import type { Draft, Generator, Level } from "./types";
import { cap, int, numberOptions, pick, shuffle, textOptions } from "./rng";

/** Number questions: choice on level 1-2, typed on level 3 (no guessing). */
function num(
  r: () => number,
  level: Level,
  prompt: string,
  answer: number,
  likely: number[],
  rest: Pick<Draft, "hints" | "explanation" | "visual">,
  min = 0,
  max = Number.POSITIVE_INFINITY,
): Draft {
  return level === 3
    ? { prompt, input: "number", answer: String(answer), ...rest }
    : { prompt, input: "choice", answer: String(answer), options: numberOptions(r, answer, likely, min, max), ...rest };
}

const NAMES = ["Sam", "Noor", "Lotte", "Daan", "Mila", "Finn", "Zoë", "Luuk", "Yara", "Bram"];
const THINGS = [
  { one: "appel", many: "appels", emoji: "🍎" },
  { one: "knikker", many: "knikkers", emoji: "🔵" },
  { one: "sticker", many: "stickers", emoji: "⭐" },
  { one: "koekje", many: "koekjes", emoji: "🍪" },
  { one: "ballon", many: "ballonnen", emoji: "🎈" },
  { one: "potlood", many: "potloden", emoji: "✏️" },
];

export const getallen: Generator = (r, level) => {
  const max = level === 1 ? 50 : 99;
  const v = int(r, 0, 3);
  if (v === 0) {
    const n = int(r, 11, max);
    const t = Math.floor(n / 10);
    return num(r, level, `Hoeveel tientallen zitten er in ${n}?`, t, [n % 10, t + 1, t - 1], {
      visual: { kind: "base10", tens: t, ones: n % 10 },
      hints: ["Kijk naar het eerste cijfer. Dat zijn de tientallen.", `De blokken van 10 zijn de tientallen. Tel ze.`],
      explanation: `${n} = ${t} tientallen en ${n % 10} eenheden.`,
    }, 0, 9);
  }
  if (v === 1) {
    const t = int(r, 1, Math.floor(max / 10));
    const o = int(r, 0, 9);
    const n = t * 10 + o;
    return num(r, level, `${t} tientallen en ${o} eenheden. Welk getal is dat?`, n, [o * 10 + t, t + o, n + 10], {
      visual: { kind: "base10", tens: t, ones: o },
      hints: ["Een tiental is 10. Hoeveel is dat samen?", `${t} × 10 = ${t * 10}. Tel er de eenheden bij.`],
      explanation: `${t * 10} + ${o} = ${n}.`,
    }, 10, 99);
  }
  if (v === 2) {
    let a = int(r, 10, max), b = int(r, 10, max);
    while (b === a) b = int(r, 10, max);
    const big = Math.max(a, b);
    return {
      prompt: `Welk getal is groter: ${a} of ${b}?`,
      input: "choice", options: [String(a), String(b)], answer: String(big),
      hints: ["Kijk eerst naar de tientallen.", "Zijn de tientallen gelijk? Kijk dan naar de eenheden."],
      explanation: `${big} is groter dan ${Math.min(a, b)}.`,
    };
  }
  const n = int(r, 11, max - 1);
  const before = r() < 0.5;
  const ans = before ? n - 1 : n + 1;
  return num(r, level, `Welk getal komt ${before ? "vlak voor" : "vlak na"} ${n}?`, ans, [n + (before ? 1 : -1), n + 10, n - 10], {
    visual: { kind: "numberline", min: Math.max(0, n - 5), max: n + 5, step: 1, marks: [n] },
    hints: [before ? "Ga één stapje terug op de getallenlijn." : "Ga één stapje vooruit op de getallenlijn."],
    explanation: `${before ? "Voor" : "Na"} ${n} komt ${ans}.`,
  }, 0, 100);
};

export const optellenAftrekken: Generator = (r, level) => {
  const add = r() < 0.5;
  if (add) {
    let a: number, b: number;
    if (level === 1) { a = int(r, 1, 7) * 10 + int(r, 0, 3); b = int(r, 1, 6); }
    else if (level === 2) { a = int(r, 15, 70); b = int(r, 5, 9); }
    else { a = int(r, 15, 60); b = int(r, 12, 39); }
    const ans = a + b;
    if (ans > 100) return optellenAftrekken(r, level);
    const split = b >= 10;
    return num(r, level, `${a} + ${b} = ?`, ans, [ans + 10, ans - 10, ans + 1, ans - 1], {
      hints: [
        split ? `Splits ${b} in ${Math.floor(b / 10) * 10} en ${b % 10}.` : `Maak eerst het tiental vol.`,
        split ? `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}. Dan nog + ${b % 10}.` : `${a} + ${b} = ${ans}.`,
      ],
      explanation: split ? `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}, en + ${b % 10} = ${ans}.` : `${a} + ${b} = ${ans}.`,
    }, 0, 100);
  }
  let a: number, b: number;
  if (level === 1) { a = int(r, 3, 9) * 10 + int(r, 3, 9); b = int(r, 1, 3); }
  else if (level === 2) { a = int(r, 21, 90); b = int(r, 5, 9); }
  else { a = int(r, 40, 99); b = int(r, 12, 38); }
  if (b >= a) return optellenAftrekken(r, level);
  const ans = a - b;
  const split = b >= 10;
  return num(r, level, `${a} − ${b} = ?`, ans, [ans + 10, ans - 10, ans + 1, ans - 1, a + b], {
    hints: [
      split ? `Splits ${b} in ${Math.floor(b / 10) * 10} en ${b % 10}.` : "Haal eerst terug tot een rond tiental.",
      split ? `${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}. Dan nog − ${b % 10}.` : `${a} − ${b} = ${ans}.`,
    ],
    explanation: split ? `${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}, en − ${b % 10} = ${ans}.` : `${a} − ${b} = ${ans}.`,
  }, 0, 100);
};

export const tafels: Generator = (r, level) => {
  const tables = level === 1 ? [2, 5, 10] : [2, 3, 4, 5, 10];
  const t = pick(r, tables);
  const m = int(r, 1, 10);
  const ans = t * m;
  const inverse = level === 3 && r() < 0.4;
  const visual = { kind: "emojis" as const, emoji: pick(r, ["🍎", "⭐", "🐟", "🌸"]), count: ans, perGroup: t };
  const hints = [`Denk aan ${m} groepjes van ${t}.`, `Tel door: ${Array.from({ length: Math.min(m, 5) }, (_, i) => t * (i + 1)).join(", ")}${m > 5 ? ", ..." : ""}`];
  if (inverse) {
    return num(r, level, `? × ${t} = ${ans}`, m, [m + 1, m - 1, t], { hints, explanation: `${m} × ${t} = ${ans}.`, visual }, 0, 12);
  }
  return num(r, level, `${m} × ${t} = ?`, ans, [ans + t, ans - t, m + t, ans + 1], { hints, explanation: `${m} × ${t} = ${ans}.`, visual }, 0, 100);
};

export const delen: Generator = (r, level) => {
  const d = pick(r, level === 1 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
  const q = int(r, 2, Math.min(10, Math.floor(50 / d)));
  const total = d * q;
  const thing = pick(r, THINGS);
  const story = r() < 0.5;
  const visual = { kind: "emojis" as const, emoji: thing.emoji, count: total, perGroup: q };
  const hints = [`Hoe vaak past ${d} in ${total}? Denk aan de tafel van ${d}.`, `${d} × ? = ${total}`];
  return num(r, level,
    story ? `${total} ${thing.many} eerlijk verdelen over ${d} kinderen. Hoeveel krijgt elk kind?` : `${total} ÷ ${d} = ?`,
    q, [q + 1, q - 1, d, total - d], { hints, explanation: `${total} ÷ ${d} = ${q}, want ${q} × ${d} = ${total}.`, visual }, 0, 50);
};

export const verdubbelenHalveren: Generator = (r, level) => {
  const double = r() < 0.5;
  const n = double ? int(r, level === 1 ? 2 : 5, level === 3 ? 50 : 25) : 2 * int(r, level === 1 ? 2 : 5, level === 3 ? 50 : 25);
  const ans = double ? n * 2 : n / 2;
  return num(r, level, double ? `Het dubbele van ${n} is ...` : `De helft van ${n} is ...`, ans,
    double ? [n + 2, n + 10, n * 3] : [n - 2, n / 2 + 1, n / 2 - 1], {
      hints: double ? [`Dubbel is hetzelfde getal nog een keer: ${n} + ${n}.`] : [`De helft is: verdeel in 2 gelijke delen.`, `${ans} + ${ans} = ${n}`],
      explanation: double ? `${n} + ${n} = ${ans}.` : `${ans} + ${ans} = ${n}, dus de helft van ${n} is ${ans}.`,
    }, 0, 200);
};

export const reeksen: Generator = (r, level) => {
  const step = pick(r, level === 1 ? [2, 5, 10] : level === 2 ? [2, 3, 5, 10, -2, -5, -10] : [3, 4, 6, 25, -3, -4, -25]);
  const len = 4;
  const start = step > 0 ? int(r, 1, 20) : int(r, 60, 100);
  const seq = Array.from({ length: len }, (_, i) => start + i * step);
  const ans = start + len * step;
  if (ans < 0 || ans > 200) return reeksen(r, level);
  const gap = level === 3 && r() < 0.5;
  if (gap) {
    const hole = int(r, 1, len - 2);
    const shown = seq.map((x, i) => (i === hole ? "?" : String(x))).join(", ");
    return num(r, level, `${shown}. Welk getal hoort op de plek van het vraagteken?`, seq[hole], [seq[hole] + 1, seq[hole] - 1, seq[hole] + step], {
      hints: [`Kijk hoeveel de getallen telkens verschillen.`, `${seq[1]} − ${seq[0]} = ${step}`],
      explanation: `De reeks gaat steeds ${step > 0 ? "+" : "−"}${Math.abs(step)}.`,
    }, 0, 200);
  }
  return num(r, level, `${seq.join(", ")}, ... Welk getal komt hierna?`, ans, [ans + step, ans - step, seq[len - 1] + 1], {
    hints: ["Kijk hoeveel de getallen telkens verschillen.", `Van ${seq[0]} naar ${seq[1]} is ${step > 0 ? "+" : "−"}${Math.abs(step)}.`],
    explanation: `De reeks gaat steeds ${step > 0 ? "+" : "−"}${Math.abs(step)}. ${seq[len - 1]} ${step > 0 ? "+" : "−"} ${Math.abs(step)} = ${ans}.`,
  }, 0, 200);
};

export const schatten: Generator = (r, level) => {
  if (r() < 0.5) {
    const n = int(r, 11, 94);
    const ans = Math.round(n / 10) * 10;
    return num(r, level, `Rond ${n} af op een tiental.`, ans, [Math.floor(n / 10) * 10, Math.ceil(n / 10) * 10, ans + 10], {
      visual: { kind: "numberline", min: Math.floor(n / 10) * 10, max: Math.floor(n / 10) * 10 + 10, step: 1, marks: [n] },
      hints: ["Welk tiental ligt het dichtst bij?", "Eenheden 5 of meer: omhoog. Minder dan 5: omlaag."],
      explanation: `${n} ligt het dichtst bij ${ans}.`,
    }, 0, 100);
  }
  const a = int(r, 11, 55), b = int(r, 11, 44);
  const ans = Math.round(a / 10) * 10 + Math.round(b / 10) * 10;
  return num(r, level, `Schat: ${a} + ${b} is ongeveer ...`, ans, [Math.round((a + b) / 10) * 10 + 10, ans - 10, ans + 10], {
    hints: [`Rond ${a} en ${b} eerst af op een tiental.`],
    explanation: `${a} ≈ ${Math.round(a / 10) * 10} en ${b} ≈ ${Math.round(b / 10) * 10}. Samen ongeveer ${ans}.`,
  }, 0, 120);
};

export const woordsommen: Generator = (r, level) => {
  const who = pick(r, NAMES);
  const th = pick(r, THINGS);
  const kind = int(r, 0, level === 1 ? 1 : 3);
  if (kind === 0) {
    const a = int(r, 5, 30), b = int(r, 3, 20);
    return num(r, level, `${who} heeft ${a} ${th.many}. ${who} krijgt er ${b} bij. Hoeveel ${th.many} heeft ${who} nu?`, a + b, [a - b, a + b + 10, a + b - 1], {
      hints: ["Krijgt = erbij. Welke som hoort daarbij?", `${a} + ${b}`], explanation: `${a} + ${b} = ${a + b}.`,
    }, 0, 100);
  }
  if (kind === 1) {
    const a = int(r, 15, 50), b = int(r, 3, 14);
    return num(r, level, `${who} heeft ${a} ${th.many}. ${who} geeft er ${b} weg. Hoeveel ${th.many} heeft ${who} nog?`, a - b, [a + b, a - b + 10, a - b - 1], {
      hints: ["Weggeven = eraf. Welke som hoort daarbij?", `${a} − ${b}`], explanation: `${a} − ${b} = ${a - b}.`,
    }, 0, 100);
  }
  if (kind === 2) {
    const n = pick(r, [2, 3, 4, 5, 10]), m = int(r, 2, 8);
    return num(r, level, `${who} heeft ${n} zakjes met in elk zakje ${m} ${th.many}. Hoeveel ${th.many} zijn dat samen?`, n * m, [n + m, n * m + n, n * m - m], {
      visual: { kind: "emojis", emoji: th.emoji, count: n * m, perGroup: m },
      hints: [`${n} zakjes met telkens ${m}. Dat is een keer-som.`, `${n} × ${m}`], explanation: `${n} × ${m} = ${n * m}.`,
    }, 0, 100);
  }
  const n = pick(r, [2, 3, 4, 5]), m = int(r, 2, 8);
  return num(r, level, `${who} verdeelt ${n * m} ${th.many} eerlijk over ${n} bakjes. Hoeveel ${th.many} komen er in elk bakje?`, m, [n, m + 1, m - 1], {
    visual: { kind: "emojis", emoji: th.emoji, count: n * m, perGroup: m },
    hints: ["Eerlijk verdelen = delen.", `${n * m} ÷ ${n}`], explanation: `${n * m} ÷ ${n} = ${m}.`,
  }, 0, 100);
};

export const meterCentimeter: Generator = (r, level) => {
  if (r() < 0.5) {
    const m = int(r, 1, level === 1 ? 2 : 5), cm = level === 1 ? 0 : int(r, 0, 9) * (level === 2 ? 10 : 1) + (level === 3 ? int(r, 0, 9) : 0);
    const tot = m * 100 + cm;
    return num(r, level, `${m} meter${cm ? ` en ${cm} cm` : ""}. Hoeveel centimeter is dat?`, tot, [m * 10 + cm, m + cm, tot + 10], {
      hints: ["1 meter is 100 centimeter.", `${m} meter = ${m * 100} cm`], explanation: `${m} m = ${m * 100} cm${cm ? `, en ${cm} cm erbij is ${tot} cm` : ""}.`,
    }, 0, 1000);
  }
  const m = int(r, 1, 5), extra = int(r, 0, 9) * 10;
  const tot = m * 100 + extra;
  return num(r, level, `${tot} cm. Hoeveel hele meters zijn dat?`, m, [m + 1, m - 1, tot / 10 | 0], {
    hints: ["100 cm is 1 meter."], explanation: `${tot} cm = ${m} m en ${extra} cm.`,
  }, 0, 10);
};

export const gewicht: Generator = (r, level) => {
  if (level === 1 || r() < 0.5) {
    const items = [["een mier", 0.001], ["een appel", 0.2], ["een boek", 0.5], ["een kat", 4], ["een hond", 20], ["een fiets", 15], ["een olifant", 5000], ["een auto", 1000]] as const;
    const a = pick(r, items);
    let b = pick(r, items);
    while (b[0] === a[0]) b = pick(r, items);
    const heavy = a[1] > b[1] ? a : b;
    return { prompt: `Wat is zwaarder: ${a[0]} of ${b[0]}?`, input: "choice", options: [a[0], b[0]], answer: heavy[0],
      hints: ["Denk aan hoe zwaar je het kunt tillen."], explanation: `${cap(heavy[0])} is zwaarder.` };
  }
  const kg = int(r, 1, 5);
  return num(r, level, `${kg} kilogram is ... gram.`, kg * 1000, [kg * 100, kg * 10, kg * 1000 + 100], {
    hints: ["1 kilogram is 1000 gram."], explanation: `${kg} kg = ${kg * 1000} g.`,
  }, 0, 6000);
};

export const liter: Generator = (r, level) => {
  const n = int(r, 2, 9);
  const v = int(r, 0, 1);
  if (v === 0) {
    return num(r, level, `Een fles bevat 1 liter. Hoeveel liter zit er in ${n} flessen?`, n, [n + 1, n - 1, n * 10], {
      visual: { kind: "emojis", emoji: "🍼", count: n }, hints: ["Elke fles is 1 liter."], explanation: `${n} × 1 liter = ${n} liter.`,
    }, 0, 100);
  }
  const half = int(r, 1, 5);
  return num(r, level, `Een bak heeft ${half * 2} halve liters water. Hoeveel hele liters is dat?`, half, [half * 2, half + 1, half - 1], {
    hints: ["Twee halve liters is 1 hele liter."], explanation: `${half * 2} halve liters = ${half} liter.`,
  }, 0, 20);
};

const KLOK_NAMES = (h: number) => ({
  0: `${h} uur`, 15: `kwart over ${h}`, 30: `half ${h === 12 ? 1 : h + 1}`, 45: `kwart voor ${h === 12 ? 1 : h + 1}`,
} as Record<number, string>);

export const klok: Generator = (r, level) => {
  const mins = level === 1 ? pick(r, [0, 30]) : pick(r, [0, 15, 30, 45]);
  const h = int(r, 1, 12);
  const names = KLOK_NAMES(h);
  const ans = names[mins];
  const digital = `${h}:${String(mins).padStart(2, "0")}`;
  if (level === 3 && r() < 0.5) {
    const opts = textOptions(r, digital, Object.keys(names).map((m) => `${h}:${String(m).padStart(2, "0")}`));
    return { prompt: `Het is ${ans}. Hoe schrijf je dat digitaal?`, input: "choice", options: opts, answer: digital,
      hints: ["Half 3 is 2:30. Half is altijd een uur terug!"], explanation: `${ans} is ${digital}.` };
  }
  return { prompt: "Hoe laat is het?", input: "choice", options: textOptions(r, ans, Object.values(names)), answer: ans,
    visual: { kind: "clock", hour: h, minute: mins },
    hints: ["De kleine wijzer wijst het uur aan. De grote wijzer de minuten.", "Grote wijzer op 3 = kwart over, op 6 = half, op 9 = kwart voor."],
    explanation: `${digital} is ${ans}.` };
};

export const geld: Generator = (r, level) => {
  const v = int(r, 0, level === 1 ? 0 : 2);
  if (v === 0) {
    const price = int(r, 2, level === 1 ? 9 : 40);
    const paid = [5, 10, 20, 50].find((x) => x > price)!;
    return num(r, level, `Iets kost €${price}. Je betaalt met €${paid}. Hoeveel krijg je terug?`, paid - price, [paid + price, paid - price + 1, paid - price + 10], {
      hints: ["Teruggeven = betaald min prijs.", `${paid} − ${price}`], explanation: `€${paid} − €${price} = €${paid - price}.`,
    }, 0, 60);
  }
  if (v === 1) {
    const a = int(r, 2, 30), b = int(r, 2, 30);
    return num(r, level, `Je koopt iets van €${a} en iets van €${b}. Hoeveel betaal je samen?`, a + b, [Math.abs(a - b), a + b + 10, a + b - 1], {
      hints: ["Samen betalen = optellen."], explanation: `€${a} + €${b} = €${a + b}.`,
    }, 0, 100);
  }
  const f = int(r, 1, 4), t = int(r, 1, 4);
  const tot = f * 5 + t * 2;
  return num(r, level, `Je hebt ${f} briefjes van €5 en ${t} munten van €2. Hoeveel geld is dat samen?`, tot, [f * 5 + t, f + t, tot + 5], {
    hints: [`${f} × 5 = ${f * 5}`, `${t} × 2 = ${t * 2}`], explanation: `${f * 5} + ${t * 2} = ${tot}.`,
  }, 0, 100);
};

const DAGEN = ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"];
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

export const kalender: Generator = (r, level) => {
  if (r() < 0.5) {
    const i = int(r, 0, 6);
    const after = r() < 0.5;
    const ans = DAGEN[(i + (after ? 1 : 6)) % 7];
    return { prompt: `Welke dag komt ${after ? "na" : "voor"} ${DAGEN[i]}?`, input: "choice",
      options: textOptions(r, ans, shuffle(r, DAGEN.filter((d) => d !== ans))), answer: ans,
      hints: ["Zeg de dagen van de week op een rijtje."], explanation: `${cap(ans)} komt ${after ? "na" : "voor"} ${DAGEN[i]}.` };
  }
  const i = int(r, 0, 11);
  const after = r() < 0.5 || level === 1;
  const ans = MAANDEN[(i + (after ? 1 : 11)) % 12];
  return { prompt: `Welke maand komt ${after ? "na" : "voor"} ${MAANDEN[i]}?`, input: "choice",
    options: textOptions(r, ans, shuffle(r, MAANDEN.filter((d) => d !== ans))), answer: ans,
    hints: ["Zeg de maanden op een rijtje, vanaf januari."], explanation: `${cap(ans)} komt ${after ? "na" : "voor"} ${MAANDEN[i]}.` };
};

const SHAPES = [
  { q: "Hoeveel hoeken heeft een driehoek?", a: "3", d: ["2", "4", "5"], e: "Een driehoek heeft 3 hoeken en 3 zijden." },
  { q: "Hoeveel zijden heeft een vierkant?", a: "4", d: ["3", "5", "6"], e: "Een vierkant heeft 4 even lange zijden." },
  { q: "Hoeveel hoeken heeft een cirkel?", a: "0", d: ["1", "2", "4"], e: "Een cirkel is rond. Hij heeft geen hoeken." },
  { q: "Hoeveel zijden heeft een zeshoek?", a: "6", d: ["4", "5", "8"], e: "Zes-hoek: 6 hoeken en 6 zijden." },
  { q: "Welke vorm heeft 4 even lange zijden?", a: "vierkant", d: ["rechthoek", "driehoek", "cirkel"], e: "Bij een vierkant zijn alle zijden even lang." },
  { q: "Welke vorm is rond?", a: "cirkel", d: ["vierkant", "driehoek", "rechthoek"], e: "Een cirkel is rond." },
  { q: "Welke letter is symmetrisch: A of F?", a: "A", d: ["F", "allebei", "geen van beide"], e: "De A heeft een middenlijn. Beide kanten zijn gelijk." },
  { q: "Een bal is een ... (3D)", a: "bol", d: ["cirkel", "kubus", "piramide"], e: "Een bal is een bol." },
  { q: "Een dobbelsteen is een ... (3D)", a: "kubus", d: ["bol", "cilinder", "piramide"], e: "Een dobbelsteen is een kubus. Hij heeft 6 vlakken." },
  { q: "Hoeveel vlakken heeft een kubus?", a: "6", d: ["4", "8", "12"], e: "Een kubus heeft 6 vlakken." },
];
export const vormen: Generator = (r) => {
  const s = pick(r, SHAPES);
  return { prompt: s.q, input: "choice", options: textOptions(r, s.a, s.d), answer: s.a, hints: ["Stel je de vorm voor of teken hem snel."], explanation: s.e };
};

export const breuken: Generator = (r, level) => {
  const half = r() < 0.5 || level === 1;
  const n = half ? 2 * int(r, 2, 15) : 4 * int(r, 1, 10);
  const ans = half ? n / 2 : n / 4;
  const thing = pick(r, THINGS);
  return num(r, level, `Je hebt ${n} ${thing.many}. Je geeft ${half ? "de helft" : "een kwart"} weg. Hoeveel is dat?`, ans,
    [half ? n : n / 2, ans + 1, ans - 1], {
      visual: { kind: "emojis", emoji: thing.emoji, count: n, perGroup: ans },
      hints: half ? ["De helft is 1 van 2 gelijke delen."] : ["Een kwart is 1 van 4 gelijke delen.", "Een kwart is de helft van de helft."],
      explanation: half ? `${n} ÷ 2 = ${ans}.` : `${n} ÷ 4 = ${ans}.`,
    }, 0, 100);
};

export const tabellen: Generator = (r, level) => {
  const fruit = shuffle(r, ["appel", "peer", "banaan", "sinaasappel"]).slice(0, 3);
  const counts = fruit.map(() => int(r, 2, 12));
  const table = { kind: "table" as const, headers: ["Fruit", "Aantal"], rows: fruit.map((f, i) => [f, String(counts[i])]) };
  if (r() < 0.5 || level === 1) {
    const mx = Math.max(...counts);
    if (counts.filter((c) => c === mx).length > 1) return tabellen(r, level);
    const ans = fruit[counts.indexOf(mx)];
    return { prompt: "Welk fruit is er het meest?", input: "choice", options: textOptions(r, ans, fruit), answer: ans, visual: table,
      hints: ["Zoek het grootste getal in de tabel."], explanation: `${cap(ans)} heeft het grootste aantal: ${mx}.` };
  }
  const total = counts.reduce((a, b) => a + b, 0);
  return num(r, level, "Hoeveel stuks fruit zijn er samen?", total, [total - 1, total + 1, total + 10], {
    visual: table, hints: ["Tel alle aantallen bij elkaar op."], explanation: `${counts.join(" + ")} = ${total}.`,
  }, 0, 100);
};
