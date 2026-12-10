// Manifesto de módulo (ADR-001). Sem dependências de servidor: pode ser importado em qualquer lugar.

export type QuotaPeriod = "month" | "total";

export interface QuotaDefinition {
  /** "month" zera todo mês; "total" acumula (ex.: vagas ativas são contadas na hora, não aqui). */
  period: QuotaPeriod;
  description: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface ModuleDefinition {
  /** Chave estável, igual à usada no catálogo do banco (PlanModule.moduleKey). */
  key: string;
  name: string;
  description: string;
  /** O núcleo fica sempre ligado, em qualquer plano. */
  alwaysOn?: boolean;
  /** Outros módulos necessários. "core" é implícito. */
  dependsOn?: readonly string[];
  quotas?: Readonly<Record<string, QuotaDefinition>>;
  nav?: readonly NavItem[];
  permissions?: readonly string[];
}

export function defineModule<const M extends ModuleDefinition>(definition: M): M {
  return definition;
}

export interface ModuleRegistry {
  readonly modules: readonly ModuleDefinition[];
  get(key: string): ModuleDefinition | undefined;
  keys(): string[];
}

/** Monta o registro e valida chaves duplicadas, dependências inexistentes e ciclos. */
export function createRegistry(modules: readonly ModuleDefinition[]): ModuleRegistry {
  const byKey = new Map<string, ModuleDefinition>();
  for (const m of modules) {
    if (byKey.has(m.key)) throw new Error(`Módulo duplicado: ${m.key}`);
    byKey.set(m.key, m);
  }
  for (const m of modules) {
    for (const dep of m.dependsOn ?? []) {
      if (!byKey.has(dep)) throw new Error(`Módulo ${m.key} depende de ${dep}, que não existe`);
    }
  }
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (key: string, path: string[]) => {
    if (done.has(key)) return;
    if (visiting.has(key)) throw new Error(`Dependência circular: ${[...path, key].join(" -> ")}`);
    visiting.add(key);
    for (const dep of byKey.get(key)?.dependsOn ?? []) visit(dep, [...path, key]);
    visiting.delete(key);
    done.add(key);
  };
  for (const m of modules) visit(m.key, []);

  return {
    modules,
    get: (key) => byKey.get(key),
    keys: () => [...byKey.keys()],
  };
}
