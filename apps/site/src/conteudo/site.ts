// Textos do site institucional (issue #43). Fonte: doc "Site da Plugse: estrutura e textos (v1)",
// https://claude.ai/artifact/RDxGe3BzMXvRsJ4yAUYGVG. Mude os textos aqui, não nos componentes.

export const SITE = {
  nome: "Plugse",
  url: "https://plugse.com.br",
  tituloSeo: "Plugse: recrutamento para PMEs e consultorias de RH",
  descricaoSeo:
    "Publique vagas, receba currículos e veja por que cada candidato combina com a vaga. A IA explica, sua equipe decide. Entre na lista de espera.",
  // Pendente (doc, "Para decidir"): razão social e CNPJ do rodapé.
  empresaResponsavel: null as string | null,
  emailContato: "ola@plugse.com.br",
} as const;

const MENU_COMPLETO = [
  { href: "#como-funciona", rotulo: "Como funciona" },
  { href: "#para-quem", rotulo: "Para quem é" },
  { href: "#candidatos", rotulo: "Para candidatos" },
  { href: "#planos", rotulo: "Planos" },
];

export const CTA_PRINCIPAL = "Entrar na lista de espera";

export const HERO = {
  titulo: "O caminho mais curto entre a sua vaga e a pessoa certa.",
  subtitulo:
    "O Plugse é o sistema de recrutamento para pequenas e médias empresas e consultorias de RH. Você publica a vaga, recebe os currículos e vê, para cada candidato, por que ele combina ou não com a vaga. A decisão continua sendo da sua equipe.",
  linkSecundario: "Ver como funciona",
  imagemAlt: "Tela do Plugse com uma vaga e a lista de candidatos, cada um com a nota da triagem.",
};

export const PROBLEMA = {
  titulo: "Recrutar não deveria ocupar a semana inteira.",
  texto:
    "Currículos chegam por e-mail, planilha e mensagem. Alguém precisa ler um por um, lembrar quem já foi chamado e responder quem ficou de fora. Na correria, muita gente boa fica sem resposta.",
};

export const COMO_FUNCIONA = {
  titulo: "Da vaga publicada à pessoa contratada, em quatro passos.",
  passos: [
    {
      titulo: "Publique a vaga.",
      texto:
        "Um assistente com IA ajuda a escrever a descrição. A vaga ganha uma página de carreiras, link curto e QR Code para divulgar onde quiser. Dá para esconder o salário ou o nome da empresa.",
    },
    {
      titulo: "Receba candidaturas.",
      texto:
        "O candidato se inscreve pelo navegador, sem criar conta, e envia o currículo em PDF. Ele aceita os termos de privacidade e acompanha a candidatura por uma página própria.",
    },
    {
      titulo: "Veja a triagem explicada.",
      texto:
        "A IA lê cada currículo e dá uma nota de 0 a 100, sempre com os pontos fortes, as lacunas e perguntas para a entrevista. Ela não reprova ninguém: quem decide é a sua equipe.",
    },
    {
      titulo: "Mova no quadro e dê retorno.",
      texto:
        "Arraste os candidatos pelas etapas, comente com a equipe e envie o retorno por e-mail com modelos prontos.",
    },
  ],
};

export const PARA_QUEM = {
  titulo: "Feito para quem contrata sem ter um RH grande.",
  publicos: [
    {
      titulo: "Pequenas e médias empresas.",
      texto:
        "Para o dono ou o gestor que abre vagas e precisa de ajuda para encontrar as pessoas certas sem perder dias lendo currículos.",
    },
    {
      titulo: "Consultorias de RH.",
      texto:
        "Para quem recruta para vários clientes e quer mostrar a cada um uma triagem clara e justificada.",
    },
  ],
};

// O lado de quem se candidata (pedido do Fernando em 11/12/2026).
// Fatos do M2 (issue #15) e do MVP: sem login, PDF, perguntas rápidas,
// página de acompanhamento (#16) e retorno por e-mail para cada candidato.
export const CANDIDATOS = {
  titulo: "Do outro lado, candidatar-se leva menos de um minuto.",
  texto:
    "Muita gente boa desiste no meio de um cadastro longo. No Plugse, a pessoa abre o link da vaga, preenche o básico, anexa o currículo e pronto. Para a sua empresa, isso quer dizer mais candidatos chegando até o fim.",
  itens: [
    {
      titulo: "Sem conta e sem senha.",
      texto:
        "A pessoa se candidata pelo navegador do celular ou do computador, direto no link da vaga.",
    },
    {
      titulo: "Só o que importa.",
      texto: "Nome, e-mail, telefone, o currículo em PDF e algumas perguntas rápidas sobre a vaga.",
    },
    {
      titulo: "Sabe em que pé está.",
      texto:
        "Cada candidatura tem uma página para acompanhar, e o retorno chega por e-mail, mesmo quando a resposta é não.",
    },
    {
      titulo: "Avaliada por pessoas.",
      texto: "A IA organiza os currículos, mas quem decide é sempre a equipe que contrata.",
    },
  ],
  celular: {
    descricao:
      "Exemplo de candidatura no celular: a vaga de Atendente de loja, os campos de nome, e-mail e telefone, o currículo em PDF anexado e o botão Enviar candidatura.",
    vaga: "Atendente de loja",
    empresa: "Loja Centro · Campinas, SP",
    campos: [
      { rotulo: "Nome", valor: "Camila Rocha" },
      { rotulo: "E-mail", valor: "camila@email.com" },
      { rotulo: "WhatsApp ou telefone", valor: "(19) 99876-5432" },
    ],
    arquivo: "curriculo-camila.pdf",
    botao: "Enviar candidatura",
    selo: "Sem cadastro",
  },
} as const;

export const CONFIANCA = {
  titulo: "IA que explica, gente que decide.",
  itens: [
    {
      titulo: "Nota com motivo.",
      texto: "Toda nota vem com pontos fortes, lacunas e perguntas. Nada de número solto.",
    },
    {
      titulo: "A decisão é humana.",
      texto: "A IA organiza e sugere; reprovar ou aprovar é sempre uma pessoa da sua equipe.",
    },
    {
      titulo: "Feito para a LGPD.",
      // Só "banco de dados no Brasil" até confirmar a região do provedor de IA (doc, "Para decidir").
      texto:
        "O candidato dá consentimento ao se inscrever e cada análise da IA fica registrada. Os dados da sua empresa ficam separados dos de outras empresas, com banco de dados no Brasil.",
    },
    {
      titulo: "Feito para o Brasil.",
      texto:
        "CLT, PJ, estágio e outros regimes de contratação, em português, do jeito que o RH brasileiro trabalha.",
    },
    {
      titulo: "Entrar sem senha.",
      texto:
        "Sua equipe entra por um link enviado ao e-mail. Você convida as pessoas e define quem pode o quê.",
    },
  ],
};

export type ChavePlano = "start" | "essencial" | "pro-ia" | "scale";

export interface Plano {
  chave: ChavePlano;
  nome: string;
  paraQuem: string;
  vagasAtivas: string;
  triagens: string;
  retornoAutomatico: boolean;
  /** Preço do PRD V1.5. Só aparece com PLANOS.mostrarPrecos = true. */
  preco: string;
}

export const PLANOS = {
  titulo: "Comece grátis e cresça quando precisar.",
  texto:
    "Todos os planos têm página de carreiras, candidatura sem login, triagem explicada e quadro de etapas. Os preços de lançamento serão combinados com as empresas do piloto.",
  // Decisão do Fernando (10/12/2026): seção de planos oculta por enquanto. Ligar quando os
  // planos do piloto estiverem fechados. mostrarPrecos só vale com a seção visível.
  mostrarSecao: false,
  mostrarPrecos: false,
  precoOculto: "Preço de lançamento sob consulta",
  // Limites de packages/platform/src/catalog.ts. Se o catálogo mudar, atualize aqui.
  lista: [
    {
      chave: "start",
      nome: "Start",
      paraQuem: "Para quem vai abrir a primeira vaga.",
      vagasAtivas: "1 vaga ativa",
      triagens: "30 triagens com IA",
      retornoAutomatico: false,
      preco: "Grátis",
    },
    {
      chave: "essencial",
      nome: "Essencial",
      paraQuem: "Para a empresa que contrata todo mês.",
      vagasAtivas: "5 vagas ativas",
      triagens: "150 triagens com IA",
      retornoAutomatico: true,
      preco: "R$ 129",
    },
    {
      chave: "pro-ia",
      nome: "Pro IA",
      paraQuem: "Para a empresa com várias vagas abertas.",
      vagasAtivas: "Vagas ativas sem limite",
      triagens: "Triagens com IA sem limite",
      retornoAutomatico: true,
      preco: "R$ 249",
    },
    {
      chave: "scale",
      nome: "Scale",
      paraQuem: "Para consultorias de RH.",
      vagasAtivas: "Vagas ativas sem limite",
      triagens: "Triagens com IA sem limite",
      retornoAutomatico: true,
      preco: "R$ 449",
    },
  ] satisfies Plano[],
};

export const LISTA_ESPERA = {
  titulo: "Seja uma das primeiras empresas a usar o Plugse.",
  texto:
    "Estamos abrindo o Plugse para um grupo pequeno de empresas e consultorias. Deixe seu contato e falamos com você para combinar o acesso.",
  botao: "Quero entrar na lista",
  sucesso:
    "Pronto! Você está na lista. Mandamos uma confirmação para o seu e-mail e entramos em contato em breve.",
  // Texto da caixa de consentimento, com o link para a política no meio.
  consentimento: {
    antes:
      "Concordo que a Plugse use estes dados para falar comigo sobre o acesso ao produto, conforme a",
    link: "Política de Privacidade",
    depois: ". Posso pedir a exclusão a qualquer momento.",
  },
};

export const OPCOES = {
  perfil: [
    { valor: "empresa", rotulo: "Empresa contratando para si" },
    { valor: "consultoria", rotulo: "Consultoria de RH" },
  ],
  tamanho: [
    { valor: "1-4", rotulo: "1 a 4 funcionários" },
    { valor: "5-49", rotulo: "5 a 49 funcionários" },
    { valor: "50-200", rotulo: "50 a 200 funcionários" },
    { valor: "200+", rotulo: "Mais de 200 funcionários" },
  ],
  vagasPorMes: [
    { valor: "1", rotulo: "1 por mês" },
    { valor: "2-5", rotulo: "2 a 5 por mês" },
    { valor: "6-20", rotulo: "6 a 20 por mês" },
    { valor: "20+", rotulo: "Mais de 20 por mês" },
  ],
} as const;

export const PERGUNTAS = [
  {
    pergunta: "A IA decide quem é contratado?",
    resposta:
      "Não. Ela lê os currículos e explica a nota de cada um. Quem aprova ou reprova é a sua equipe.",
  },
  {
    pergunta: "O candidato precisa criar conta?",
    resposta: "Não. Ele se inscreve pelo navegador e envia o currículo em PDF.",
  },
  {
    pergunta: "Como fica a LGPD?",
    resposta:
      "O candidato aceita os termos ao se inscrever, cada análise da IA fica registrada e os dados de cada empresa ficam separados.",
  },
  {
    pergunta: "Quando posso começar?",
    resposta: "Estamos liberando o acesso aos poucos, por ordem da lista de espera.",
  },
];

export const EMAIL_CONFIRMACAO = {
  assunto: "Você está na lista de espera do Plugse",
  texto: (nome: string) =>
    `Olá, ${nome}! Recebemos seu cadastro. Estamos liberando o Plugse para um grupo pequeno de empresas e vamos falar com você em breve para combinar o acesso. Se não foi você que se cadastrou, é só responder este e-mail que apagamos seus dados. Equipe Plugse.`,
};

export const MENU = MENU_COMPLETO.filter((i) => i.href !== "#planos" || PLANOS.mostrarSecao);
