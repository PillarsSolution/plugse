// O "mundo da Plugse": filme rolado pela página (skill scroll-world). Cada cena tem uma imagem
// (still) e um clipe; entre cenas há conectores. Enquanto `pronto` for false (imagens e vídeos
// ainda não gerados), a home mostra o HeroOndas no lugar do filme.
import { COMO_FUNCIONA, CONFIANCA, HERO, LISTA_ESPERA } from "./site";

export interface CenaMundo {
  id: string;
  rotulo: string;
  titulo: string;
  texto: string;
  /** O que a cena mostra: vira o prompt da imagem. */
  roteiro: string;
  scroll?: number;
  linger?: number;
  cta?: { primary: { label: string; href: string } };
}

const passo = (i: number) => COMO_FUNCIONA.passos[i]!;

export const MUNDO = {
  pronto: false,
  pasta: "/mundo",
  cenas: [
    {
      id: "empresa",
      rotulo: "A vaga",
      titulo: HERO.titulo,
      texto: HERO.subtitulo,
      roteiro: "Pequena empresa de bairro com uma vaga aberta, placa na porta, equipe atarefada.",
      scroll: 1.6,
      linger: 0.4,
    },
    {
      id: "alcance",
      rotulo: "Publicar",
      titulo: passo(0).titulo,
      texto: passo(0).texto,
      roteiro:
        "Ondas laranja saem do prédio e se espalham pela cidade em miniatura, chegando a casas e pessoas.",
    },
    {
      id: "candidatos",
      rotulo: "Candidaturas",
      titulo: passo(1).titulo,
      texto: passo(1).texto,
      roteiro: "Pessoas seguem caminhos que convergem para a empresa, cada uma com um currículo.",
    },
    {
      id: "triagem",
      rotulo: "Triagem",
      titulo: CONFIANCA.titulo,
      texto: passo(2).texto,
      roteiro:
        "Bancada iluminada onde currículos viram cartões com marcas de pontos fortes e lacunas; uma pessoa revisa.",
      scroll: 1.5,
      linger: 0.4,
    },
    {
      id: "quadro",
      rotulo: "Retorno",
      titulo: passo(3).titulo,
      texto: passo(3).texto,
      roteiro:
        "Parede com quadro de etapas e cartões; envelopes voam de volta para as casas da cidade.",
    },
    {
      id: "encontro",
      rotulo: "Encontro",
      titulo: LISTA_ESPERA.titulo,
      texto: LISTA_ESPERA.texto,
      roteiro: "A pessoa certa chega à porta da empresa; aperto de mãos numa praça ensolarada.",
      scroll: 1.6,
      linger: 0.5,
      cta: { primary: { label: "Quero entrar na lista", href: "#lista-de-espera" } },
    },
  ] satisfies CenaMundo[],
};

/** Config do mountScrollWorld a partir das cenas (arquivos em public/mundo/). */
export function configMundo(cenas: readonly CenaMundo[] = MUNDO.cenas, pasta = MUNDO.pasta) {
  return {
    nav: false,
    atmosphere: false,
    diveScroll: 1.3,
    connScroll: 0.9,
    crossfade: 0.1,
    sections: cenas.map((c) => ({
      id: `mundo-${c.id}`,
      label: c.rotulo,
      still: `${pasta}/${c.id}.webp`,
      stillMobile: `${pasta}/${c.id}-m.webp`,
      clip: `${pasta}/${c.id}.mp4`,
      clipMobile: `${pasta}/${c.id}-m.mp4`,
      title: c.titulo,
      body: c.texto,
      scroll: c.scroll,
      linger: c.linger,
      cta: c.cta,
    })),
    connectors: cenas.slice(1).map((_, i) => `${pasta}/conector-${i + 1}.mp4`),
    connectorsMobile: cenas.slice(1).map((_, i) => `${pasta}/conector-${i + 1}-m.mp4`),
  };
}
