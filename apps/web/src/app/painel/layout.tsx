import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/entrar/actions";
import { requireMembership } from "@/auth/sessao";
import { ROLE_LABEL } from "@/modules/core/equipe/papeis";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const { session, membership } = await requireMembership();
  return (
    <div className="pl pl-app">
      <header className="pl-app__header">
        <strong>{membership.organization.name}</strong>
        <nav className="pl-nav" aria-label="Menu principal">
          <Link href="/painel">Início</Link>
          <Link href="/painel/equipe">Equipe</Link>
        </nav>
        <span>
          {session.user.name || session.user.email} · {ROLE_LABEL[membership.role]}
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
