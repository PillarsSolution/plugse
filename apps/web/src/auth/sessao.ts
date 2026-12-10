import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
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
