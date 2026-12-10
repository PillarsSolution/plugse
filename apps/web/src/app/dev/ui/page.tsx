import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ehProducao } from "@/lib/ambiente";
import { TelaVaga } from "./tela-vaga";

export const metadata: Metadata = { title: "Design system | Plugse", robots: { index: false } };

/** Vitrine do design system: a tela de referência "Vaga com candidatos". Fora da produção. */
export default async function DevUiPage({
  searchParams,
}: {
  searchParams: Promise<{ tema?: string }>;
}) {
  if (ehProducao()) notFound();
  const { tema } = await searchParams;
  return <TelaVaga initialTheme={tema === "escuro" ? "dark" : "light"} />;
}
