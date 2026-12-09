import { describe, expect, it } from "vitest";
import { DEFAULT_PIPELINE_STAGES, lgpdExpiry } from "./defaults";

describe("defaults", () => {
  it("tem as 6 etapas do Kanban na ordem do PRD", () => {
    expect(DEFAULT_PIPELINE_STAGES.map((s) => s.type)).toEqual([
      "APPLIED",
      "SCREENING",
      "INTERVIEW",
      "OFFER",
      "HIRED",
      "REJECTED",
    ]);
  });

  it("calcula a expiração LGPD em 24 meses", () => {
    expect(lgpdExpiry(new Date("2026-12-09T12:00:00Z")).toISOString().slice(0, 7)).toBe("2028-12");
  });
});
