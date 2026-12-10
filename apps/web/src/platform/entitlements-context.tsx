"use client";

import { type Entitlements, isModuleEnabled } from "@plugse/platform/entitlements";
import { createContext, type ReactNode, useContext } from "react";

const EntitlementsContext = createContext<Entitlements | null>(null);

/** Carregue os direitos no servidor (getEntitlements) e passe aqui, no layout da área logada. */
export function EntitlementsProvider({
  value,
  children,
}: {
  value: Entitlements;
  children: ReactNode;
}) {
  return <EntitlementsContext.Provider value={value}>{children}</EntitlementsContext.Provider>;
}

export function useEntitlements(): Entitlements {
  const ent = useContext(EntitlementsContext);
  if (!ent) throw new Error("useEntitlements precisa de <EntitlementsProvider>");
  return ent;
}

export function useModuleEnabled(moduleKey: string): boolean {
  return isModuleEnabled(useEntitlements(), moduleKey);
}
