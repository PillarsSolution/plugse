import { getPrisma } from "@plugse/db";
import { resolverAmbiente, variaveisFaltando } from "@/lib/ambiente";

export const dynamic = "force-dynamic";

/**
 * Verificação de saúde para monitoramento e para conferir um deploy:
 * ambiente, versão (commit), banco e variáveis obrigatórias. Nunca devolve valores de segredos.
 */
export async function GET() {
  const faltando = variaveisFaltando();
  let banco: "ok" | "erro" = "ok";
  try {
    await getPrisma().$queryRaw`SELECT 1`;
  } catch {
    banco = "erro";
  }
  const ok = banco === "ok" && faltando.length === 0;
  const ambiente = resolverAmbiente();
  return Response.json(
    {
      ok,
      ambiente,
      versao: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      banco,
      // Em produção, só a contagem: o nome das variáveis não precisa ficar público.
      variaveisFaltando: ambiente === "producao" ? faltando.length : faltando,
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
