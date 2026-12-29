import { describe, expect, it } from "vitest";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { compileSolidity } from "@/lib/sandbox/compiler";

describe("Curriculum Content Quality & Depth Standards", () => {
  it("Stream 1 Theory: every lesson has an analogy, glossary, substantive sections, quickCheck, and deepDive", () => {
    expect(THEORY_MODULES).toHaveLength(6);
    for (const mod of THEORY_MODULES) {
      expect(mod.lessons.length).toBeGreaterThanOrEqual(2);
      expect(mod.quiz.length).toBeGreaterThanOrEqual(4);
      for (const lesson of mod.lessons) {
        expect(lesson.analogy.title.length).toBeGreaterThan(5);
        expect(lesson.analogy.story.length).toBeGreaterThanOrEqual(120);
        expect(lesson.glossary.length).toBeGreaterThanOrEqual(2);
        expect(lesson.sections.length).toBeGreaterThanOrEqual(1);
        const totalBodyChars = lesson.sections
          .flatMap((s) => s.paragraphs)
          .join(" ").length;
        expect(totalBodyChars).toBeGreaterThanOrEqual(120);
        expect(lesson.quickCheck.options.length).toBeGreaterThanOrEqual(3);
        expect(lesson.quickCheck.correctIndex).toBeGreaterThanOrEqual(0);
        expect(lesson.quickCheck.correctIndex).toBeLessThan(
          lesson.quickCheck.options.length
        );
        expect(lesson.quickCheck.explanation.length).toBeGreaterThan(30);

        // Deep Dive completeness gate
        expect(lesson.deepDive.subtitle.length).toBeGreaterThanOrEqual(20);
        expect(lesson.deepDive.sections.length).toBeGreaterThanOrEqual(1);
        const deepChars = lesson.deepDive.sections
          .flatMap((s) => s.paragraphs)
          .join(" ").length;
        expect(deepChars, `${mod.id}:${lesson.id} deepDive paragraphs`).toBeGreaterThanOrEqual(150);
        expect(lesson.deepDive.evmTrace.steps.length).toBeGreaterThanOrEqual(3);
        expect(lesson.deepDive.productionIncident.rootCause.length).toBeGreaterThanOrEqual(40);
        expect(lesson.deepDive.handsOnChallenge.code.length).toBeGreaterThanOrEqual(50);
      }
      expect(mod.lessons.some((l) => Boolean(l.visualizer))).toBe(true);
    }
  });

  it("Stream 1 Theory Labs: every sandboxSnippet and deepDive handsOnChallenge compiles cleanly with solc 0.8.28", async () => {
    for (const mod of THEORY_MODULES) {
      for (const lesson of mod.lessons) {
        if (lesson.sandboxSnippet) {
          const res = await compileSolidity({
            [lesson.sandboxSnippet.fileName]: lesson.sandboxSnippet.code,
          });
          expect(
            res.success,
            `Failed compiling sandboxSnippet ${mod.id}:${lesson.id} (${lesson.sandboxSnippet.fileName}): ${res.errors.map((e) => e.formattedMessage || e.message).join("\n")}`
          ).toBe(true);
        }

        const deep = lesson.deepDive.handsOnChallenge;
        const deepRes = await compileSolidity({
          [deep.fileName]: deep.code,
        });
        expect(
          deepRes.success,
          `Failed compiling deepDive lab ${mod.id}:${lesson.id} (${deep.fileName}): ${deepRes.errors.map((e) => e.formattedMessage || e.message).join("\n")}`
        ).toBe(true);
      }
    }
  }, 60_000);

  it("Stream 2 Builder: every level (1–6) has >= 4 guided steps with concept, instruction, pitfall, and hint", () => {
    expect(BUILD_LEVELS).toHaveLength(6);
    for (const level of BUILD_LEVELS) {
      expect(level.steps.length).toBeGreaterThanOrEqual(4);
      for (const step of level.steps) {
        expect(step.concept.length).toBeGreaterThan(40);
        expect(step.instruction.length).toBeGreaterThan(30);
        expect(step.commonMistake.length).toBeGreaterThan(30);
        expect(step.hint.length).toBeGreaterThan(20);
      }
    }
  });

  it("Stream 3 Deconstruction: every protocol annotation includes plainEnglish, workedExample, and failure scenario", () => {
    expect(PROTOCOL_DECONSTRUCTIONS).toHaveLength(6);
    for (const protocol of PROTOCOL_DECONSTRUCTIONS) {
      expect(protocol.annotations.length).toBeGreaterThanOrEqual(2);
      expect(protocol.experiments.length).toBeGreaterThanOrEqual(1);
      expect(protocol.auditChallenge.question.length).toBeGreaterThan(20);
      expect(protocol.auditChallenge.options.length).toBeGreaterThanOrEqual(3);
      for (const ann of protocol.annotations) {
        expect(ann.plainEnglish.length).toBeGreaterThan(50);
        expect(ann.workedExample.length).toBeGreaterThan(40);
        expect(ann.whatBreaksIfRemoved.length).toBeGreaterThan(40);
      }
    }
  });
});
