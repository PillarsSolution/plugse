"use client";

import type { ReactNode } from "react";
import { useModuleEnabled } from "./entitlements-context";

/**
 * Mostra `children` só se o módulo estiver ativo para a empresa.
 * Sem `fallback`, mostra um convite para conhecer os planos. Use `fallback={null}` para esconder.
 * A interface só esconde: o servidor sempre confere com requireModule.
 */
export function ModuleGate({
  module,
  children,
  fallback,
}: {
  module: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const enabled = useModuleEnabled(module);
  if (enabled) return <>{children}</>;
  if (fallback !== undefined) return <>{fallback}</>;
  return (
    <p role="note">
      Este recurso não está no seu plano. <a href="/configuracoes/plano">Conheça os planos</a>
    </p>
  );
}
