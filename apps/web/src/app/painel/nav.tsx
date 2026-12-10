"use client";

import { Sidebar } from "@plugse/ui";
import Link from "next/link";
import { LogoMenu } from "@/components/logo-menu";
import { usePathname } from "next/navigation";

const ITEMS = [
  { label: "Início", href: "/painel", icon: "home" as const },
  { label: "Vagas", href: "/painel/vagas", icon: "briefcase" as const },
  { label: "Equipe", href: "/painel/equipe", icon: "users" as const },
];

function isCurrentItem(pathname: string, href: string): boolean {
  if (href === "/painel") return pathname === "/painel";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu lateral do painel. */
export function PainelNav({ userName, detail }: { userName: string; detail: string }) {
  const pathname = usePathname();
  return (
    <Sidebar
      logo={<LogoMenu />}
      groups={[
        {
          label: "Geral",
          items: ITEMS.map((i) => ({ ...i, current: isCurrentItem(pathname, i.href) })),
        },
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
