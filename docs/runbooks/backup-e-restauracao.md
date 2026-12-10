# Backup e restauração do banco de produção

O Neon guarda o histórico do banco (PITR, "point-in-time restore"). A janela depende do plano do Neon
(veja Settings → Storage no projeto `plugse-producao`); o mínimo para produção é 7 dias.

## Restaurar (incidente)

1. No Neon, projeto `plugse-producao` → Branches → a branch de produção → **Restore**.
2. Escolha o horário imediatamente anterior ao problema. O Neon guarda o estado atual numa branch de
   backup antes de restaurar, então dá para voltar atrás.
3. Confira `https://app.plugse.com.br/api/saude` e o painel.
4. Registre o incidente: horário, o que se perdeu entre o ponto restaurado e agora, e quem foi avisado.
   Se houver dados pessoais perdidos ou expostos, avalie a comunicação à ANPD e aos titulares (LGPD, art. 48).

## Teste de restauração (obrigatório uma vez, depois a cada trimestre)

Sem mexer em produção:

1. No `plugse-producao`, crie uma branch nova a partir de um horário passado ("Create branch" → "Past data"),
   chamada `teste-restauracao-AAAA-MM-DD`.
2. Conecte nela (`psql "<url da branch>"`) e confira: `SELECT count(*) FROM organizations;`,
   o mesmo para as tabelas de usuários e vagas, comparando com a produção.
3. Apague a branch de teste.
4. Anote abaixo.

| Data | Quem | Ponto restaurado | Resultado |
| ---- | ---- | ---------------- | --------- |
|      |      |                  |           |
