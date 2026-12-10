"use client";

import { Sidebar } from "@plugse/ui";
import Image from "next/image";
import Link from "next/link";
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
      logo={
        <Image
          src="/plugse-logo-negativo.svg"
          alt="Plugse"
          width={125}
          height={40}
          style={{ width: "auto", height: 40 }}
          priority
        />
      }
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
