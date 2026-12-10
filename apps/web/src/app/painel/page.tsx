import type { Metadata } from "next";
import Link from "next/link";
import { getOrgContext } from "@/platform/org-context";

export const metadata: Metadata = { title: "Painel | Plugse" };

export default async function PainelPage() {
  const { user } = await getOrgContext();
  const firstName = user.name.split(" ")[0];
  return (
    <section>
      <h1>Olá{firstName ? `, ${firstName}` : ""}!</h1>
      <p>Sua conta está pronta. Em breve você vai publicar vagas por aqui.</p>
      <p>
        Enquanto isso, <Link href="/painel/equipe">convide sua equipe</Link>.
      </p>
    </section>
  );
}
