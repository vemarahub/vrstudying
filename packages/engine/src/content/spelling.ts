/**
 * Spelling word bank, Groep 4. ALL ITEMS ARE DRAFT: an adult must approve them (admin > content)
 * before children see them. Each record: [word, sentence with ___, ...misspellings].
 */
export type SpellingRecord = [word: string, sentence: string, ...wrong: string[]];

export interface SpellingSkill {
  key: string;
  /** "word" skills fill a gap; "sentence" skills choose the correctly written sentence. */
  mode: "word" | "sentence";
  rule: string;
  hints: string[];
  records: SpellingRecord[];
}

export const SPELLING: SpellingSkill[] = [
  {
    key: "klanken", mode: "word",
    rule: "Korte klank: de medeklinker verdubbelt (bak-ker). Lange klank: één medeklinker (la-chen, wa-ter).",
    hints: ["Zeg het woord in stukjes (lettergrepen). Hoor je een korte of een lange klank?", "Korte klank? Dan schrijf je twee medeklinkers: bak-ker."],
    records: [
      ["bakker", "De ___ bakt vers brood.", "baker", "backer"],
      ["lopen", "Ik wil graag naar school ___.", "loppen", "loopen"],
      ["kamer", "Mijn ___ is boven.", "kammer", "kaamer"],
      ["zomer", "In de ___ is het warm.", "zommer", "zoomer"],
      ["tomaten", "Ik hou van ___ op mijn brood.", "tommaten", "tomaaten"],
      ["water", "Ik drink een glas ___.", "waater", "watter"],
      ["tafel", "We eten aan de ___.", "taffel", "taafel"],
      ["regen", "Het is slecht weer: ___ en wind.", "reegen", "regeen"],
      ["poppen", "Ze speelt met haar ___.", "popen", "pohpen"],
      ["bladeren", "In de herfst vallen de ___ van de bomen.", "bladderen", "blaadren"],
    ],
  },
  {
    key: "eer_oor_eur", mode: "word",
    rule: "-eer, -oor en -eur klinken anders. Leer ze als woordbeelden: deur, kleur, geur, oor, beer.",
    hints: ["Zeg het woord langzaam. Hoor je eer, oor of eur?", "Welk woord past bij de zin? Soms bestaan de andere woorden ook, maar ze passen niet."],
    records: [
      ["deur", "Doe de ___ dicht.", "deer", "door", "doer"],
      ["kleur", "Welke ___ heeft jouw jas?", "kleer", "kloor", "kluur"],
      ["geur", "De bloem heeft een lekkere ___.", "geer", "goor", "geuer"],
      ["oor", "Ik hoor met mijn ___.", "eur", "eer", "oer"],
      ["beer", "In het bos woont een grote ___.", "beur", "boor", "bier"],
      ["veer", "Een ___ van een vogel is licht.", "veur", "voor", "vier"],
      ["meer", "We zwemmen in het ___.", "meur", "moor", "mier"],
      ["koor", "Zij zingt in een ___.", "keur", "keer", "kuur"],
      ["weer", "Het ___ is vandaag mooi.", "weur", "woor", "wier"],
      ["eerlijk", "Wees ___ en vertel de waarheid.", "eurlijk", "oorlijk", "eerlijck"],
    ],
  },
  {
    key: "aai_ooi_oei", mode: "word",
    rule: "Bij -aai, -ooi en -oei schrijf je aan het eind altijd een i: haai, mooi, boei. Niet met j of y.",
    hints: ["Hoor je aai, ooi of oei aan het eind?", "Aan het eind van het woord schrijf je een i, niet een j of een y."],
    records: [
      ["haai", "In de zee zwemt een ___.", "hai", "haaj", "haay"],
      ["draaien", "Het wiel kan ___.", "draien", "draijen", "draayen"],
      ["kraai", "Een zwarte ___ zit op het dak.", "krai", "kraj", "kray"],
      ["mooi", "Wat een ___ jurk!", "moi", "mooj", "mooy"],
      ["hooi", "De koe eet ___.", "hoi", "hooj", "hooy"],
      ["boei", "De ___ drijft in het water.", "boi", "boej", "boey"],
      ["groeien", "De bloemen ___ snel.", "groijen", "groien", "grooien"],
      ["bloeien", "In de lente ___ de bloemen.", "bloijen", "bloien", "blooien"],
      ["zaaien", "De boer gaat graan ___.", "zaijen", "zaien", "zayen"],
      ["baai", "Het schip ligt in de ___.", "bai", "baj", "bay"],
    ],
  },
  {
    key: "ei_ij", mode: "word",
    rule: "ei en ij klinken hetzelfde. Je moet het woord onthouden: trein, klein, ei, eiland, maar ijs, tijd, pijn, lijst.",
    hints: ["ei en ij klinken hetzelfde. Hoe schrijf je dit woord? Denk aan het woordbeeld.", "Maak het woord langer of denk aan een woord uit dezelfde familie."],
    records: [
      ["trein", "Wij reizen met de ___.", "trijn", "treijn"],
      ["klein", "De muis is ___.", "klijn", "kleijn"],
      ["ijs", "In de zomer eet ik een ___.", "eis", "iis", "ys"],
      ["tijd", "Het is ___ om te gaan.", "teid", "tyd", "tijt"],
      ["pijn", "Mijn hoofd doet ___.", "pein", "pyn"],
      ["eiland", "We varen naar een ___.", "ijland", "eyland"],
      ["lijst", "Ik maak een ___ met boodschappen.", "leist", "lyst"],
      ["meisje", "Dat ___ heet Anna.", "mijsje", "meysje", "meesje"],
      ["ei", "Ik eet een gekookt ___.", "ij", "ey", "eij"],
      ["rijden", "Wij gaan op de fiets ___.", "reiden", "ryden"],
    ],
  },
  {
    key: "d_t", mode: "word",
    rule: "Aan het eind hoor je soms een t, maar je schrijft een d. Maak het woord langer: hond, honden. Kat, katten: dan is het een t.",
    hints: ["Maak het woord langer (meer dan één): hond, hon-den. Hoor je een d of een t?", "In het langere woord hoor je de d of de t duidelijk. Dat schrijf je ook aan het eind."],
    records: [
      ["hond", "De ___ blaft hard.", "hont", "hondt"],
      ["kind", "Dat ___ speelt buiten.", "kint", "kindt"],
      ["hand", "Geef me je ___.", "hant", "handt"],
      ["pad", "Op het ___ ligt een steen.", "pat", "padt"],
      ["brood", "Ik eet graag een stuk ___.", "broot", "brot"],
      ["mand", "De was zit in de ___.", "mant", "mandt"],
      ["hoed", "Hij draagt een ___ op zijn hoofd.", "hoet", "hoedt"],
      ["bed", "Ik lig in mijn ___.", "bet", "bedt"],
      ["mat", "De ___ ligt voor de deur.", "mad", "matt"],
      ["kat", "De ___ drinkt melk.", "kad", "katt"],
    ],
  },
  {
    key: "verkleinwoorden", mode: "word",
    rule: "Een verkleinwoord maak je met -je, -tje, -pje of -etje: huisje, boompje, bloemetje, ringetje.",
    hints: ["Maak het woord klein. Welk eindje past: -je, -tje, -pje of -etje?", "Na een m schrijf je -pje (boompje). Na een korte klank + l, n, r, m of ng schrijf je -etje (ringetje)."],
    records: [
      ["huisje", "Het poppenhuis is een klein ___.", "huistje", "huissje"],
      ["boompje", "Het ___ staat in de tuin.", "boomtje", "boomje"],
      ["bloemetje", "Ik geef mama een ___.", "bloemtje", "bloemje"],
      ["hondje", "Het schattige ___ rent rond.", "hontje", "hondtje"],
      ["kindje", "Het ___ slaapt in de wieg.", "kintje", "kindtje"],
      ["ringetje", "Ze draagt een gouden ___.", "ringtje", "ringje"],
      ["stoeltje", "Het ___ is voor de baby.", "stoelje", "stoeletje"],
      ["mannetje", "Daar staat een klein ___.", "manntje", "mannje"],
      ["balletje", "Hij speelt met een ___.", "baltje", "balje"],
      ["sterretje", "Het ___ aan de hemel schittert.", "sterrtje", "sterje"],
    ],
  },
  {
    key: "meervouden", mode: "word",
    rule: "Meestal maak je het meervoud met -en (boeken). Na -el, -er, -em en -aar vaak met -s (tafels). Bij woorden op -a, -o, -u en -i: 's (foto's, opa's).",
    hints: ["Wat is het meervoud (meer dan één)? Doe -en of -s erbij.", "Eindigt het woord op een klinker als a of o? Dan schrijf je 's (foto's)."],
    records: [
      ["foto's", "Ik maak twee ___ (foto).", "fotos", "fotoën"],
      ["opa's", "Mijn twee ___ (opa) wonen ver weg.", "opas", "opaas"],
      ["tafels", "In de klas staan veel ___ (tafel).", "tafelen", "tafeln"],
      ["boeken", "Ik leen vijf ___ (boek) in de bibliotheek.", "boeks", "boekken"],
      ["bomen", "In het park staan hoge ___ (boom).", "boomen", "bommen"],
      ["wekkers", "Er staan twee ___ (wekker) op tafel.", "wekkeren", "wekker's"],
      ["dagen", "De week heeft zeven ___ (dag).", "daggen", "dags"],
      ["kinderen", "De ___ (kind) spelen buiten.", "kinders", "kinden"],
      ["eieren", "In de doos zitten zes ___ (ei).", "eien", "eiers"],
      ["auto's", "Op de weg rijden veel ___ (auto).", "autos", "autoos"],
    ],
  },
  {
    key: "samengestelde", mode: "word",
    rule: "Een samengesteld woord bestaat uit twee woorden die je aan elkaar schrijft: fiets + band = fietsband.",
    hints: ["Uit welke twee woorden bestaat het? Schrijf ze aan elkaar.", "Schrijf nooit een spatie in een samengesteld woord."],
    records: [
      ["fietsband", "Mijn ___ is lek.", "fiets band", "fietsbant"],
      ["schooltas", "Ik stop mijn boeken in mijn ___.", "school tas", "schooltass"],
      ["zonnebloem", "Een ___ is geel en groot.", "zonbloem", "zonne bloem"],
      ["appelboom", "In de tuin staat een ___.", "appel boom", "apelboom"],
      ["voetbal", "Wij spelen ___ op het veld.", "voet bal", "voetbaal"],
      ["regenjas", "Het regent, dus trek je ___ aan.", "regen jas", "reegenjas"],
      ["boterham", "Ik eet een ___ met kaas.", "boter ham", "botterham"],
      ["speeltuin", "Wij gaan naar de ___.", "speel tuin", "speeltuun"],
      ["vliegtuig", "Het ___ vliegt hoog.", "vlieg tuig", "vliegtuik"],
      ["sneeuwpop", "Ik maak een ___ in de tuin.", "sneeuw pop", "sneuwpop"],
    ],
  },
  {
    key: "au_ou_ui_eu", mode: "word",
    rule: "au en ou klinken hetzelfde: auto, maar koud en hout. ui en eu zijn andere klanken: huis, muis, neus, leuk.",
    hints: ["Hoor je au/ou, ui of eu? Denk aan het woordbeeld.", "au en ou klinken hetzelfde. Je moet het woord onthouden."],
    records: [
      ["auto", "Papa rijdt in de ___.", "outo", "awto"],
      ["koud", "In de winter is het ___.", "kaut", "kout"],
      ["hout", "De tafel is van ___.", "haut", "houd"],
      ["pauze", "In de ___ spelen we buiten.", "pouze", "pause"],
      ["blauw", "De lucht is ___.", "blou", "blouw"],
      ["huis", "Wij wonen in een ___.", "heus", "huus"],
      ["muis", "De kat vangt een ___.", "meus", "mous"],
      ["duif", "De ___ zit op het dak.", "deif", "dauf"],
      ["neus", "Mijn ___ is koud.", "nuis", "noos"],
      ["leuk", "Wat is dat ___!", "luik", "lauk"],
    ],
  },
  {
    key: "hoofdletter_punt", mode: "sentence",
    rule: "Een zin begint met een hoofdletter en eindigt met een punt (.), vraagteken (?) of uitroepteken (!). Namen van mensen, steden en landen krijgen een hoofdletter. Dagen en maanden niet.",
    hints: ["Kijk naar het begin van de zin. Staat daar een hoofdletter?", "Kijk ook naar de namen en het einde van de zin. Staat daar een punt, vraagteken of uitroepteken?"],
    records: [
      ["Mijn vriend heet Daan.", "", "mijn vriend heet Daan.", "Mijn vriend heet daan.", "Mijn Vriend heet Daan."],
      ["Op zaterdag gaan wij naar Utrecht.", "", "Op Zaterdag gaan wij naar Utrecht.", "Op zaterdag gaan wij naar utrecht.", "op zaterdag gaan wij naar Utrecht."],
      ["Wat een mooie dag!", "", "wat een mooie dag!", "Wat een mooie dag", "Wat een Mooie dag!"],
      ["Heb jij een hond?", "", "heb jij een hond?", "Heb jij een hond.", "Heb jij een hond"],
      ["Sara en Noor spelen buiten.", "", "sara en Noor spelen buiten.", "Sara en noor spelen buiten.", "Sara en Noor spelen buiten"],
      ["Waar woont Tim?", "", "Waar woont tim?", "Waar woont Tim.", "waar woont Tim?"],
      ["Ik ga morgen naar school.", "", "ik ga morgen naar school.", "Ik ga morgen naar school", "Ik Ga morgen naar school."],
      ["Wij wonen in Nederland.", "", "Wij wonen in nederland.", "wij wonen in Nederland.", "Wij wonen in Nederland"],
      ["Kijk eens, een regenboog!", "", "kijk eens, een regenboog!", "Kijk eens, een regenboog.", "Kijk eens, een Regenboog!"],
      ["Wie komt er op mijn feest?", "", "wie komt er op mijn feest?", "Wie komt er op mijn feest.", "Wie komt er op mijn Feest?"],
    ],
  },
];
