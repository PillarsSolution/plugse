import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/entrar/actions";
import { getOrgContext } from "@/platform/org-context";
import { ROLE_LABEL } from "@/modules/core/equipe/papeis";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const { user, organization, role } = await getOrgContext();
  return (
    <div className="pl pl-app">
      <header className="pl-app__header">
        <strong>{organization.name}</strong>
        <nav className="pl-nav" aria-label="Menu principal">
          <Link href="/painel">Início</Link>
          <Link href="/painel/equipe">Equipe</Link>
        </nav>
        <span>
          {user.name || user.email} · {ROLE_LABEL[role]}
        </span>
        <form action={signOutAction}>
          <button type="submit" className="pl-btn pl-btn--ghost pl-btn--sm">
            Sair
          </button>
        </form>
      </header>
      <main className="pl-app__main">{children}</main>
    </div>
  );
}
