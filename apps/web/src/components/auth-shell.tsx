import Image from "next/image";
import type { ReactNode } from "react";
import s from "./auth-shell.module.css";

/** Moldura das telas de acesso (entrar, primeiro acesso, convite): logo e cartão central. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Image
          src="/plugse-logo.svg"
          alt="Plugse"
          width={150}
          height={40}
          style={{ width: "auto", height: 40 }}
          priority
        />
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function AuthAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={s.alert}>
      {children}
    </p>
  );
}
