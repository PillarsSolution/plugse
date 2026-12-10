"use client";

import { Sidebar } from "@plugse/ui";
import Link from "next/link";
import { LogoMenu } from "@/components/logo-menu";
import { usePathname } from "next/navigation";

const ITEMS = [
  { label: "Início", href: "/painel", icon: "home" as const },
  { label: "Equipe", href: "/painel/equipe", icon: "users" as const },
];

/** Menu lateral do painel. Os itens de vagas entram com as issues da F1. */
export function PainelNav({ userName, detail }: { userName: string; detail: string }) {
  const pathname = usePathname();
  return (
    <Sidebar
      logo={<LogoMenu />}
      groups={[
        { label: "Geral", items: ITEMS.map((i) => ({ ...i, current: pathname === i.href })) },
      ]}
      user={{ name: userName, detail }}
      renderLink={(item, content) => (
        <Link
          key={item.href}
          href={item.href}
          className="pl-nav__item"
          aria-current={item.current ? "page" : undefined}
        >
          {content}
        </Link>
      )}
    />
  );
}
