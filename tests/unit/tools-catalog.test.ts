import { describe, expect, it } from "vitest";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { EVM_TOOLS } from "@/data/tools/catalog";

describe("Standalone EVM Tools SEO Catalog", () => {
  it("exposes 9 unique tools with optimal SEO snippet lengths", () => {
    expect(EVM_TOOLS).toHaveLength(9);
    const ids = new Set(EVM_TOOLS.map((t) => t.id));
    expect(ids.size).toBe(EVM_TOOLS.length);

    for (const tool of EVM_TOOLS) {
      expect(tool.description.length).toBeGreaterThanOrEqual(80);
      expect(tool.description.length).toBeLessThanOrEqual(160);
      expect(tool.ogDescription.length).toBeLessThanOrEqual(125);
      expect(tool.keywords.length).toBeGreaterThanOrEqual(3);
      expect(tool.highlights.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("links every tool to valid Theory, Build, and Deconstruct entities", () => {
    const theoryIds = new Set(THEORY_MODULES.map((m) => m.id));
    const buildIds = new Set(BUILD_LEVELS.map((l) => l.id));
    const protocolIds = new Set(PROTOCOL_DECONSTRUCTIONS.map((p) => p.id));

    for (const tool of EVM_TOOLS) {
      expect(theoryIds.has(tool.relatedTheoryId)).toBe(true);
      expect(buildIds.has(tool.relatedBuildId)).toBe(true);
      expect(protocolIds.has(tool.relatedProtocolId)).toBe(true);
    }
  });
});
