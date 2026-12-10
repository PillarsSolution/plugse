/* global process, console */
/* eslint-disable no-console -- saída do build na Vercel */
// "Ignored Build Step" da Vercel (docs/ambientes.md). Sai com 0 para PULAR o build e 1 para fazer.
// O projeto de produção (APP_ENV=producao) só publica a branch "producao", que o workflow
// de release atualiza a partir de uma tag. Qualquer outro push nele é ignorado.
const appEnv = (process.env.APP_ENV ?? "").trim().toLowerCase();
const ref = process.env.VERCEL_GIT_COMMIT_REF ?? "";

if (appEnv === "producao" && ref !== "producao") {
  console.log(`Projeto de produção: ignorando a branch "${ref}". Só "producao" publica.`);
  process.exit(0);
}
console.log(`Build liberado (APP_ENV=${appEnv || "não definido"}, branch ${ref || "?"}).`);
process.exit(1);
