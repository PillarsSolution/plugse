import { defineModule } from "@plugse/platform/module";

export default defineModule({
  key: "feedback-auto",
  name: "Retorno automático",
  description: "Envia e-mail ao candidato quando ele muda de etapa no Kanban, com templates (M4).",
  permissions: ["templates:editar"],
});
