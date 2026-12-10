/**
 * Ambiente em que o app está rodando (issue #9, docs/ambientes.md).
 *
 * - local: máquina de quem desenvolve.
 * - preview: um deploy por PR na Vercel, com banco próprio (branch do Neon).
 * - homologacao: homolog.plugse.com.br, atualizado a cada merge na main.
 * - producao: app.plugse.com.br, atualizado só por release com tag.
 *
 * APP_ENV, quando definido, manda. Sem ele, a Vercel informa VERCEL_ENV ("preview" ou
 * "production"); "production" da Vercel sem APP_ENV vira homologação, nunca produção,
 * para que um projeto mal configurado não se comporte como produção por engano.
 */
export type Ambiente = "local" | "preview" | "homologacao" | "producao";

type Env = Record<string, string | undefined>;

const ALIASES: Record<string, Ambiente> = {
  local: "local",
  development: "local",
  preview: "preview",
  homologacao: "homologacao",
  homolog: "homologacao",
  staging: "homologacao",
  producao: "producao",
  production: "producao",
};

export function resolverAmbiente(env: Env = process.env): Ambiente {
  const explicito = env.APP_ENV?.trim().toLowerCase();
  if (explicito) {
    const ambiente = ALIASES[explicito];
    if (!ambiente) throw new Error(`APP_ENV inválido: "${env.APP_ENV}". Veja docs/ambientes.md.`);
    return ambiente;
  }
  if (env.VERCEL_ENV === "preview") return "preview";
  if (env.VERCEL_ENV === "production") return "homologacao";
  return "local";
}

export const ehProducao = (env: Env = process.env) => resolverAmbiente(env) === "producao";

export const ROTULO_AMBIENTE: Record<Ambiente, string> = {
  local: "Ambiente local",
  preview: "Ambiente de teste (preview)",
  homologacao: "Homologação",
  producao: "Produção",
};

/**
 * Endereço público do app. BETTER_AUTH_URL manda; num preview sem ela, usa o endereço
 * fixo da branch que a Vercel informa (VERCEL_BRANCH_URL, sem protocolo).
 */
export function urlBase(env: Env = process.env): string {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  if (env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/** Variáveis sem as quais o ambiente não pode subir. */
const OBRIGATORIAS: Record<Ambiente, readonly string[]> = {
  local: ["DATABASE_URL", "BETTER_AUTH_SECRET"],
  preview: ["DATABASE_URL", "BETTER_AUTH_SECRET"],
  homologacao: ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "RESEND_API_KEY"],
  producao: [
    "DATABASE_URL",
    "BETTER_AUTH_SECRET",
    "BETTER_AUTH_URL",
    "RESEND_API_KEY",
    "EMAIL_FROM",
  ],
};

/** Lista as variáveis obrigatórias que faltam (só nomes, nunca valores). */
export function variaveisFaltando(env: Env = process.env): string[] {
  return OBRIGATORIAS[resolverAmbiente(env)].filter((nome) => !env[nome]?.trim());
}
