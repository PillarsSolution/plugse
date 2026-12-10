// Endereço da empresa na página de carreiras (plugse.com.br/<slug>).

/** Caminhos do app que não podem virar endereço de empresa. */
export const RESERVED_SLUGS = new Set([
  "api",
  "app",
  "painel",
  "entrar",
  "sair",
  "convite",
  "boas-vindas",
  "acompanhar",
  "vagas",
  "vaga",
  "admin",
  "plugse",
  "ajuda",
  "suporte",
  "termos",
  "privacidade",
  "precos",
  "blog",
]);

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

/** Motivo de o endereço ser inválido, ou null se estiver ok. */
export function slugProblem(slug: string): string | null {
  if (slug.length < 3) return "Use pelo menos 3 caracteres.";
  if (slug.length > 48) return "Use no máximo 48 caracteres.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    return "Use só letras minúsculas, números e hífens, sem acentos.";
  if (RESERVED_SLUGS.has(slug)) return "Este endereço é reservado. Escolha outro.";
  return null;
}
