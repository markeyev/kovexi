import { describe, expect, it } from "vitest";
import { BUILD_LEVELS } from "@/data/build/levels";
import { gradeBuildLevel } from "@/lib/build/grader";

describe("Stream 2 Interactive Builder Levels (EVM Grader Suites)", () => {
  for (const level of BUILD_LEVELS) {
    it(`Level ${level.number} (${level.id}): starter fails and reference solution passes 100%`, async () => {
      const starterRes = await gradeBuildLevel(level.id, level.starterFiles);
      expect(starterRes.allPassed).toBe(false);

      const solutionRes = await gradeBuildLevel(level.id, level.solutionFiles);
      expect(solutionRes.compiled).toBe(true);
      expect(solutionRes.compileError).toBeUndefined();
      expect(solutionRes.assertions.length).toBeGreaterThan(1);
      for (const a of solutionRes.assertions) {
        expect(a.passed, `Assertion "${a.name}" failed: ${a.message}`).toBe(true);
      }
      expect(solutionRes.allPassed).toBe(true);
    });
  }
});
