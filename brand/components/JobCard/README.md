# Cartão de vaga

Resume uma vaga aberta: título, onde e como é, até onde ela chegou e quantos candidatos combinam.

- **Estrutura:** o cartão (`article.pl-job`) tem quatro partes:
  - **Topo** (`pl-job__top`): título e lista `pl-job__meta` (local, regime e modelo, salário), com um selo de status à direita.
  - **Alcance** (`pl-job__reach`): em quantos canais a vaga está e quantas pessoas alcançou. É a promessa "plugar a vaga em milhares de lugares".
  - **Números** (`dl.pl-job__stats`): candidatos, quantos combinam e há quanto tempo está aberta.
  - **Rodapé** (`pl-job__foot`): novidade e ações.
- **Status no selo:** Aberta (`success`), Pausada (neutro), Encerrada (neutro), Rascunho (neutro).
- Mostre o salário sempre que a empresa permitir: vagas com salário recebem mais candidatos.
