"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { configMundo, MUNDO } from "@/conteudo/mundo";
import { HeroOndas } from "./hero-ondas";

declare global {
  interface Window {
    mountScrollWorld?: (el: HTMLElement, config: ReturnType<typeof configMundo>) => void;
  }
}

/** Filme rolado (scroll-world). Sem os arquivos gerados, mostra o hero estático. */
export function Mundo() {
  const ref = useRef<HTMLDivElement>(null);
  const [motorPronto, setMotorPronto] = useState(false);

  useEffect(() => {
    if (!MUNDO.pronto || !motorPronto || !ref.current || !window.mountScrollWorld) return;
    if (ref.current.childElementCount > 0) return;
    window.mountScrollWorld(ref.current, configMundo());
  }, [motorPronto]);

  if (!MUNDO.pronto) return <HeroOndas />;
  return (
    <>
      <Script src="/mundo/scrub-engine.js" onReady={() => setMotorPronto(true)} />
      <div ref={ref} className="site-mundo" aria-label="Como o Plugse funciona, em cenas" />
    </>
  );
}
