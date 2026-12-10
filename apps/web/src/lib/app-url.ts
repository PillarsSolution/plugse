import { urlBase } from "./ambiente";

/** Endereço público do app (links em e-mails). */
export function appUrl(path: string): string {
  return new URL(path, urlBase()).toString();
}

/** Aceita só caminhos internos ("/painel"), nunca outro site ("//x.com", "https://..."). */
export function safeInternalPath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return fallback;
  if (value.includes("\\")) return fallback;
  return value;
}
