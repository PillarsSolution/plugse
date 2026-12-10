// Gera os estilos do pacote a partir de brand/ (fonte da verdade da marca).
// - tokens.css: variáveis CSS por tema (claro em :root, escuro em [data-theme="dark"]).
// - tailwind-theme.css: bloco @theme do Tailwind v4 apontando para as variáveis.
// - components.css: cópia de brand/components/bundle.css (classes pl-*).

import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "../../..");
export const BRAND_TOKENS = join(ROOT, "brand/tokens.json");
export const BRAND_BUNDLE = join(ROOT, "brand/components/bundle.css");
export const STYLES_DIR = join(import.meta.dirname, "../src/styles");

interface ColorToken {
  name: string;
  value: Record<string, string>;
  usage?: string;
}
interface SimpleToken {
  name: string;
  value: string;
}
interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
  textTransform?: string;
}
export interface BrandTokens {
  color: { themes: { id: string }[]; tokens: ColorToken[] };
  type: {
    families: Record<string, string>;
    groups: { family: string; styles: TypeStyle[] }[];
  };
  spacing: { tokens: SimpleToken[] };
  radius: { tokens: SimpleToken[] };
}

const HEADER = (source: string) =>
  `/* Gerado por \`pnpm --filter @plugse/ui tokens\` a partir de ${source}. Não edite à mão. */\n`;

export function loadTokens(): BrandTokens {
  return JSON.parse(readFileSync(BRAND_TOKENS, "utf8")) as BrandTokens;
}

function colorVars(tokens: BrandTokens, theme: string): string {
  return tokens.color.tokens.map((t) => `  --${t.name}: ${t.value[theme]};`).join("\n");
}

export function buildTokensCss(tokens: BrandTokens): string {
  const lines: string[] = [HEADER("brand/tokens.json")];
  lines.push(
    `:root,\n[data-theme="light"] {\n  color-scheme: light;\n${colorVars(tokens, "light")}\n}\n`,
  );
  lines.push(`[data-theme="dark"] {\n  color-scheme: dark;\n${colorVars(tokens, "dark")}\n}\n`);

  const families = Object.entries(tokens.type.families)
    // --pl-font-<nome> é definido pelo next/font no app; sem ele, vale a pilha do tokens.json.
    .map(([name, stack]) => `  --font-${name}: var(--pl-font-${name}, ${stack});`)
    .join("\n");
  const sizes = [...tokens.spacing.tokens, ...tokens.radius.tokens]
    .map((t) => `  --${t.name}: ${t.value};`)
    .join("\n");
  lines.push(`:root {\n${families}\n${sizes}\n}\n`);

  for (const group of tokens.type.groups) {
    for (const s of group.styles) {
      const decl = [
        `font: ${s.fontWeight} ${s.fontSize}/${s.lineHeight} var(--font-${group.family})`,
        s.letterSpacing ? `letter-spacing: ${s.letterSpacing}` : null,
        s.textTransform ? `text-transform: ${s.textTransform}` : null,
      ]
        .filter(Boolean)
        .join("; ");
      lines.push(`.pl-type-${s.name} { ${decl}; }`);
    }
  }
  return `${lines.join("\n")}\n`;
}

export function buildTailwindTheme(tokens: BrandTokens): string {
  const colors = tokens.color.tokens.map((t) => `  --color-${t.name}: var(--${t.name});`);
  const fonts = Object.keys(tokens.type.families).map((n) => `  --font-${n}: var(--font-${n});`);
  const spacing = tokens.spacing.tokens.map(
    (t) => `  --spacing-${t.name.replace("space-", "")}: var(--${t.name});`,
  );
  const radius = tokens.radius.tokens.map(
    (t) => `  --radius-${t.name.replace("radius-", "")}: var(--${t.name});`,
  );
  return `${HEADER("brand/tokens.json")}/* Use depois de @import "tailwindcss"; as cores seguem o tema ativo. */\n@theme inline {\n${[...colors, ...fonts, ...spacing, ...radius].join("\n")}\n}\n`;
}

export function buildComponentsCss(): string {
  return HEADER("brand/components/bundle.css") + readFileSync(BRAND_BUNDLE, "utf8");
}

/** Arquivos gerados, por nome dentro de src/styles. */
export function generateFiles(): Record<string, string> {
  const tokens = loadTokens();
  return {
    "tokens.css": buildTokensCss(tokens),
    "tailwind-theme.css": buildTailwindTheme(tokens),
    "components.css": buildComponentsCss(),
  };
}
