import { defineModule } from "@plugse/platform/module";

export default defineModule({
  key: "core",
  name: "Núcleo",
  description: "Conta, empresa, equipe, vagas, candidatura sem login e Kanban básico.",
  alwaysOn: true,
  quotas: {
    vagasAtivas: { period: "total", description: "Vagas publicadas ao mesmo tempo" },
  },
  nav: [
    { label: "Início", href: "/painel" },
    { label: "Vagas", href: "/painel/vagas" },
    { label: "Equipe", href: "/painel/equipe" },
  ],
  permissions: ["vagas:gerenciar", "equipe:gerenciar"],
});
