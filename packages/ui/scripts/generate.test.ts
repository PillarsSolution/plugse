import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateFiles, loadTokens, STYLES_DIR } from "./generate";

describe("estilos gerados", () => {
  it("estão em dia com brand/ (rode `pnpm --filter @plugse/ui tokens` se falhar)", () => {
    for (const [name, content] of Object.entries(generateFiles())) {
      expect(readFileSync(join(STYLES_DIR, name), "utf8"), name).toBe(content);
    }
  });
});

// Contraste WCAG 2.x
function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

describe("contraste AA dos textos", () => {
  const tokens = loadTokens();
  const color = (name: string, theme: string) => {
    const t = tokens.color.tokens.find((c) => c.name === name);
    if (!t) throw new Error(`token ${name} não existe`);
    return t.value[theme]!;
  };
  // [texto, fundo]: combinações usadas pelos componentes para texto (4,5:1).
  const pairs: Array<[string, string]> = [
    ["ink", "surface"],
    ["ink", "surface-soft"],
    ["ink-muted", "surface"],
    ["ink-muted", "surface-soft"],
    ["accent", "surface"],
    ["on-accent", "accent"],
    ["success", "surface"],
    ["danger", "surface"],
  ];

  for (const theme of ["light", "dark"]) {
    for (const [fg, bg] of pairs) {
      it(`${fg} sobre ${bg} (${theme}) ≥ 4,5:1`, () => {
        expect(contrast(color(fg, theme), color(bg, theme))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
