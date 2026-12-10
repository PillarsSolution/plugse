import { buttonClass } from "@plugse/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { getOrgContext } from "@/platform/org-context";
import s from "./painel.module.css";

export const metadata: Metadata = { title: "Painel | Plugse" };

export default async function PainelPage() {
  const { user } = await getOrgContext();
  const firstName = user.name.split(" ")[0];
  return (
    <>
      <h1>Olá{firstName ? `, ${firstName}` : ""}!</h1>
      <div className={s.card}>
        <h2>Sua conta está pronta</h2>
        <p>
          Em breve você vai publicar vagas por aqui. Enquanto isso, chame quem vai recrutar com
          você.
        </p>
        <div>
          <Link href="/painel/equipe" className={buttonClass()}>
            Convidar a equipe
          </Link>
        </div>
      </div>
    </>
  );
}
