// O site só aparece em buscadores na produção. Na Vercel, defina APP_ENV=producao só no
// ambiente Production do projeto plugse-site; previews ficam com noindex.
export function sitePodeSerIndexado(env: Record<string, string | undefined> = process.env) {
  return env.APP_ENV?.trim().toLowerCase() === "producao";
}
