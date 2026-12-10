// Registro de todos os módulos do app (ADR-001). Para criar um módulo novo:
// 1. crie src/modules/<chave>/module.ts com defineModule;
// 2. adicione aqui;
// 3. inclua a chave no catálogo de planos (packages/platform/src/catalog.ts) ou no banco.
import { createRegistry } from "@plugse/platform/module";
import core from "./core/module";
import feedbackAuto from "./feedback-auto/module";
import triagemIa from "./triagem-ia/module";

export const registry = createRegistry([core, triagemIa, feedbackAuto]);
