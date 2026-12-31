/** Vocabulary bank (original). ALL ITEMS ARE DRAFT until approved by an adult. */
export interface VocabRecord {
  level: 1 | 2 | 3;
  q: string;
  a: string;
  d: string[];
  e: string;
}

export const VOCABULARY: VocabRecord[] = [
  // Level 1: everyday words, synonyms and opposites.
  { level: 1, q: "Wat betekent 'vrolijk'?", a: "blij", d: ["boos", "verdrietig", "bang"], e: "Vrolijk betekent blij of gelukkig." },
  { level: 1, q: "Wat is het tegenovergestelde van 'groot'?", a: "klein", d: ["lang", "breed", "dik"], e: "Het tegenovergestelde van groot is klein." },
  { level: 1, q: "Welk woord past? De zon ... helder.", a: "schijnt", d: ["regent", "waait", "sneeuwt"], e: "De zon schijnt helder." },
  { level: 1, q: "Wat betekent 'moedig'?", a: "dapper", d: ["bang", "boos", "slim"], e: "Moedig betekent dapper, niet bang." },
  { level: 1, q: "Wat is het tegenovergestelde van 'snel'?", a: "langzaam", d: ["kort", "stil", "licht"], e: "Het tegenovergestelde van snel is langzaam." },
  { level: 1, q: "Welk woord past? Het kind ... hard omdat het pijn heeft.", a: "huilt", d: ["lacht", "zingt", "slaapt"], e: "Het kind huilt van de pijn." },
  { level: 1, q: "Wat betekent 'enorm'?", a: "heel groot", d: ["heel klein", "heel snel", "heel mooi"], e: "Enorm betekent heel erg groot." },
  { level: 1, q: "Wat is het tegenovergestelde van 'licht'?", a: "donker", d: ["warm", "droog", "stil"], e: "Het tegenovergestelde van licht is donker." },
  { level: 1, q: "Welk woord past? De vogel ... in de lucht.", a: "vliegt", d: ["zwemt", "kruipt", "graaft"], e: "Een vogel vliegt in de lucht." },
  { level: 1, q: "Wat betekent 'verdrietig'?", a: "niet blij", d: ["heel blij", "heel boos", "heel moe"], e: "Verdrietig betekent niet blij, bedroefd." },
  { level: 1, q: "Wat is het tegenovergestelde van 'nat'?", a: "droog", d: ["koud", "warm", "hard"], e: "Het tegenovergestelde van nat is droog." },
  { level: 1, q: "Welk woord betekent hetzelfde als 'blij'?", a: "vrolijk", d: ["boos", "moe", "bang"], e: "Vrolijk is een synoniem van blij." },
  { level: 1, q: "Wat is het tegenovergestelde van 'dag'?", a: "nacht", d: ["morgen", "week", "avond"], e: "Het tegenovergestelde van dag is nacht." },
  { level: 1, q: "Welk woord hoort bij: appel, peer, banaan?", a: "fruit", d: ["groente", "brood", "snoep"], e: "Appel, peer en banaan zijn soorten fruit." },
  { level: 1, q: "Welk woord hoort bij: hond, kat, konijn?", a: "huisdieren", d: ["wilde dieren", "vogels", "vissen"], e: "Hond, kat en konijn zijn huisdieren." },

  // Level 2: meaning in context, categories, odd one out.
  { level: 2, q: "Welk woord hoort er niet bij: rood, blauw, groen, tafel?", a: "tafel", d: ["rood", "blauw", "groen"], e: "Rood, blauw en groen zijn kleuren. Een tafel is een meubel." },
  { level: 2, q: "Wat betekent 'terug'?", a: "naar de plek waar je vandaan komt", d: ["heel ver weg", "voor iets anders", "zonder iets"], e: "Terug gaan is teruggaan naar waar je vandaan komt." },
  { level: 2, q: "Wat betekent 'nieuwsgierig'?", a: "je wilt graag iets weten", d: ["je bent moe", "je bent boos", "je bent bang"], e: "Nieuwsgierig zijn is graag willen weten of zien hoe iets zit." },
  { level: 2, q: "Welk woord past? De jongen is ... omdat hij zijn broodtrommel vergeten is.", a: "teleurgesteld", d: ["verrast", "trots", "opgelucht"], e: "Teleurgesteld is niet blij omdat iets anders loopt dan gehoopt." },
  { level: 2, q: "Wat is het tegenovergestelde van 'hard'?", a: "zacht", d: ["luid", "snel", "zwaar"], e: "Hard en zacht zijn tegenovergestelden (een steen is hard, een kussen is zacht)." },
  { level: 2, q: "Welk woord hoort er niet bij: auto, fiets, bus, bloem?", a: "bloem", d: ["auto", "fiets", "bus"], e: "Auto, fiets en bus zijn voertuigen. Een bloem niet." },
  { level: 2, q: "Wat betekent 'voorzichtig'?", a: "goed opletten dat er niets misgaat", d: ["heel snel", "heel hard", "zonder na te denken"], e: "Voorzichtig doe je rustig en let je goed op." },
  { level: 2, q: "Welk woord betekent hetzelfde als 'klaar'?", a: "af", d: ["begonnen", "kapot", "leeg"], e: "Klaar en af betekenen hetzelfde: je bent ermee gestopt omdat het gedaan is." },
  { level: 2, q: "Welk woord past? Mijn jas is te ... Ik heb het koud.", a: "dun", d: ["dik", "nat", "nieuw"], e: "Een dunne jas houdt niet goed warm." },
  { level: 2, q: "Een 'bakker' maakt ...", a: "brood", d: ["schoenen", "kranten", "medicijnen"], e: "Een bakker bakt brood en gebak." },
  { level: 2, q: "Een 'dokter' ...", a: "helpt zieke mensen", d: ["leert kinderen lezen", "repareert auto's", "bouwt huizen"], e: "Een dokter helpt mensen die ziek zijn." },
  { level: 2, q: "Wat betekent 'gezellig'?", a: "fijn en prettig om samen te zijn", d: ["heel stil", "heel druk", "saai"], e: "Gezellig is het als je het fijn hebt met elkaar." },

  // Level 3: figurative and trickier words.
  { level: 3, q: "'Het regent pijpenstelen.' Wat betekent dat?", a: "Het regent heel hard", d: ["Er vallen pijpen uit de lucht", "Het is droog", "Het regent een beetje"], e: "Pijpenstelen regenen is een gezegde: het regent heel hard." },
  { level: 3, q: "Wat betekent 'opgelucht'?", a: "je voelt je beter omdat een zorg weg is", d: ["je bent heel moe", "je bent in de lucht", "je bent boos"], e: "Opgelucht ben je als iets spannends goed afloopt." },
  { level: 3, q: "Welk woord betekent hetzelfde als 'ruzie'?", a: "onenigheid", d: ["vriendschap", "feest", "rust"], e: "Ruzie en onenigheid betekenen dat mensen het niet met elkaar eens zijn." },
  { level: 3, q: "Wat is het tegenovergestelde van 'zeldzaam'?", a: "gewoon", d: ["kostbaar", "klein", "oud"], e: "Zeldzaam is niet vaak. Het tegenovergestelde is gewoon: je ziet het vaak." },
  { level: 3, q: "'Hij heeft de moed in zijn schoenen gezakt.' Wat betekent dat?", a: "Hij durft het niet meer", d: ["Hij heeft nieuwe schoenen", "Hij is heel blij", "Hij is gevallen"], e: "Als de moed in je schoenen zakt, durf je het niet meer." },
  { level: 3, q: "Welk woord past? Ze lopen ... door het bos, zodat ze niemand wakker maken.", a: "zachtjes", d: ["hardop", "rennend", "juichend"], e: "Zachtjes lopen is stil lopen." },
  { level: 3, q: "Een 'schaduw' is ...", a: "een donkere plek waar geen zon komt", d: ["een heldere plek", "een soort jas", "een warme wind"], e: "In de schaduw komt het zonlicht niet." },
];
