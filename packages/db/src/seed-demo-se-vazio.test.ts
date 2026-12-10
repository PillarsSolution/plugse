import { describe, expect, it } from "vitest";
import { deveSemear } from "./seed-demo-se-vazio";

describe("deveSemear", () => {
  it("semeia só em homologação e previews", () => {
    expect(deveSemear({ APP_ENV: "homologacao", VERCEL_ENV: "production" })).toBe(true);
    expect(deveSemear({ VERCEL_ENV: "preview" })).toBe(true);
    expect(deveSemear({ APP_ENV: "producao", VERCEL_ENV: "preview" })).toBe(false);
    expect(deveSemear({ VERCEL_ENV: "production" })).toBe(false);
    expect(deveSemear({})).toBe(false);
  });
});
