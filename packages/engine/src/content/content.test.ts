import { describe, expect, it } from "vitest";
import { BANK_KIND, bankItems, bankQuestion, bankSkillKeys, pickBankItem } from "./index";
import { SPELLING } from "./spelling";
import { isCorrect } from "../questions/index";
import type { Level } from "../questions/types";

describe("content banks", () => {
  it("every skill has items with unique ids", () => {
    const ids = bankSkillKeys().flatMap((k) => bankItems(k).map((i) => i.id));
    expect(ids.length).toBeGreaterThan(100);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every item builds a valid question at every level, with the answer among the options", () => {
    for (const key of bankSkillKeys()) {
      for (const item of bankItems(key)) {
        for (const level of [1, 2, 3] as Level[]) {
          const q = bankQuestion(item.id, level, 7);
          expect(q.prompt.length).toBeGreaterThan(5);
          expect(q.hints.length).toBeGreaterThan(0);
          expect(q.explanation.length).toBeGreaterThan(3);
          if (q.input === "choice") {
            expect(q.options).toContain(q.answer);
            expect(new Set(q.options).size, item.id).toBe(q.options!.length);
            expect(q.options!.length).toBeGreaterThanOrEqual(3);
          }
          expect(isCorrect(q, q.answer)).toBe(true);
          expect(bankQuestion(item.id, level, 7)).toEqual(q);
        }
      }
    }
  });

  it("spelling records: wrong spellings differ from the answer and the word fits in the sentence", () => {
    for (const s of SPELLING) {
      for (const [word, sentence, ...wrong] of s.records) {
        expect(wrong.length, word).toBeGreaterThanOrEqual(2);
        expect(wrong, word).not.toContain(word);
        if (s.mode === "word") expect(sentence, word).toContain("___");
      }
    }
  });

  it("spelling choices are case sensitive for sentences", () => {
    const item = bankItems("hoofdletter_punt")[0];
    const q = bankQuestion(item.id, 1, 1);
    expect(isCorrect(q, q.answer.toLowerCase())).toBe(false);
  });

  it("typed dictation accepts different apostrophes and capitals", () => {
    const item = bankItems("meervouden").find((i) => i.preview.startsWith("foto's"))!;
    const q = bankQuestion(item.id, 3, 1);
    expect(q.input).toBe("text");
    expect(isCorrect(q, " Foto’s ")).toBe(true);
    expect(isCorrect(q, "fotos")).toBe(false);
  });

  it("only approved items are picked, and nothing is picked when none are approved", () => {
    const items = bankItems("klanken");
    const rand = () => 0.3;
    expect(pickBankItem("klanken", new Set(), 1, rand)).toBeNull();
    expect(pickBankItem("klanken", new Set([items[2].id]), 1, rand)).toBe(items[2].id);
  });

  it("reading questions carry the passage; every skill is registered", () => {
    const q = bankQuestion(bankItems("begrijpend_lezen")[0].id, 1, 1);
    expect(q.passage).toBeTruthy();
    expect(Object.keys(BANK_KIND)).toContain("woordenschat");
  });
});
