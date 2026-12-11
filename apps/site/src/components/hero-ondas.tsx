import { buttonClass } from "@plugse/ui";
import Link from "next/link";
import { CTA_PRINCIPAL, HERO } from "@/conteudo/site";

// Ondas do símbolo da marca se espalhando: a vaga chegando a cada vez mais gente.
// As três primeiras repetem o símbolo (escala 5,4×); as demais continuam o alcance.
const RAIOS = [70, 108, 146, 190, 240, 296, 358, 426, 500];
const LARGURAS = [38, 27, 22, 16, 12, 9, 7, 5, 4];
const ONDAS = RAIOS.map((r, i) => ({
  r,
  largura: LARGURAS[i]!,
  tom: i === 0 ? "var(--brand-orange)" : i === 1 ? "var(--wave-2)" : "var(--wave-3)",
  opacidade: i < 3 ? 1 : Math.max(0.22, 0.9 - (i - 3) * 0.13),
}));

function arco(r: number) {
  // Arco de 120° aberto para a direita, como no símbolo.
  const a = (60 * Math.PI) / 180;
  const x = Math.cos(a) * r;
  const y = Math.sin(a) * r;
  return `M ${x.toFixed(1)} ${(-y).toFixed(1)} A ${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
}

export function HeroOndas() {
  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <div className="hero__texto">
        <h1 id="hero-titulo">{HERO.titulo}</h1>
        <p>{HERO.subtitulo}</p>
        <div className="hero__acoes">
          <Link href="#lista-de-espera" className={buttonClass()}>
            {CTA_PRINCIPAL}
          </Link>
          <Link href="#como-funciona" className="hero__link">
            {HERO.linkSecundario}
          </Link>
        </div>
      </div>
      <svg className="hero__ondas" viewBox="-130 -520 660 1040" aria-hidden="true">
        <circle cx="-78" cy="-103" r="32" fill="var(--brand-navy)" />
        <rect x="-108" y="-49" width="59" height="211" rx="29.5" fill="var(--brand-navy)" />
        <path
          d="M 0 -65 A 65 65 0 0 0 0 65"
          fill="none"
          stroke="var(--brand-navy)"
          strokeWidth="49"
        />
        {ONDAS.map((o, i) => (
          <path
            key={o.r}
            d={arco(o.r)}
            fill="none"
            stroke={o.tom}
            strokeOpacity={o.opacidade}
            strokeWidth={o.largura}
            strokeLinecap="round"
            pathLength={1}
            className="hero__onda"
            style={{ animationDelay: `${i * 110}ms` }}
          />
        ))}
      </svg>
    </section>
  );
}
