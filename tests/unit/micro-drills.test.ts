import { describe, expect, it } from "vitest";
import { BUILD_LEVELS } from "@/data/build/levels";
import {
  BUILD_MICRO_DRILLS,
  applyMicroDrillSelections,
} from "@/data/build/micro-drills";
import { gradeBuildLevel } from "@/lib/build/grader";

describe("Mobile Micro-Coding Drills (All 6 Stream 2 Levels)", () => {
  it("provides a complete drill matching starter TODO anchors for every Stream 2 level", () => {
    expect(BUILD_MICRO_DRILLS).toHaveLength(BUILD_LEVELS.length);
    for (const level of BUILD_LEVELS) {
      const drill = BUILD_MICRO_DRILLS.find((d) => d.levelId === level.id);
      expect(drill, `Missing micro-drill for ${level.id}`).toBeDefined();
      const starter = level.starterFiles[level.activeFile];
      expect(drill!.slots.length).toBeGreaterThanOrEqual(3);
      for (const slot of drill!.slots) {
        expect(
          starter.includes(slot.todoAnchor),
          `${level.id}:${slot.id} todoAnchor not found in ${level.activeFile}`
        ).toBe(true);
        expect(slot.options.length).toBe(3);
        expect(slot.options.some((o) => o.id === slot.correctOptionId)).toBe(
          true
        );
      }
    }
  });

  for (const level of BUILD_LEVELS) {
    it(`${level.id}: assembled correct Micro-Code blocks compile and pass 100% of EVM grader tests`, async () => {
      const drill = BUILD_MICRO_DRILLS.find((d) => d.levelId === level.id)!;
      const selections: Record<string, string> = {};
      for (const slot of drill.slots) {
        selections[slot.id] = slot.correctOptionId;
      }
      const assembledCode = applyMicroDrillSelections(
        level.starterFiles[level.activeFile],
        drill,
        selections
      );
      const assembledFiles = {
        ...level.starterFiles,
        [level.activeFile]: assembledCode,
      };
      const result = await gradeBuildLevel(level.id, assembledFiles);
      expect(
        result.allPassed,
        `${level.id} failed grader:\n${result.compileError ?? ""}\n${result.assertions
          .filter((a) => !a.passed)
          .map((a) => `${a.name}: ${a.message}`)
          .join("\n")}`
      ).toBe(true);
    }, 30_000);
  }
});
