import "server-only";
import { getPrisma } from "@plugse/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getActiveMembership, type Actor } from "@/modules/core/equipe/servico";
import { getAuth } from "./auth";

/** Sessão da requisição atual (ou null). Memorizada por requisição. */
export const getSession = cache(async () => {
  // headers() primeiro: marca a página como dinâmica antes de tocar no banco (o build não tem banco).
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/** Exige login; sem sessão, manda para /entrar. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/entrar");
  return session;
}

/** Exige login e uma empresa; sem empresa, manda para o primeiro acesso. */
export async function requireMembership() {
  const session = await requireUser();
  const membership = await getActiveMembership(getPrisma(), session.user.id);
  if (!membership) redirect("/boas-vindas");
  const actor: Actor = {
    userId: session.user.id,
    organizationId: membership.organization.id,
    role: membership.role,
  };
  return { session, membership, actor };
}
