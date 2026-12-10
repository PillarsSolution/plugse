import { type Ambiente, ROTULO_AMBIENTE } from "@/lib/ambiente";
import styles from "./faixa-ambiente.module.css";

/** Faixa no topo de toda página fora da produção, para ninguém confundir teste com real. */
export function FaixaAmbiente({ ambiente }: { ambiente: Ambiente }) {
  if (ambiente === "producao") return null;
  return (
    <div className={styles.faixa} role="note" data-ambiente={ambiente}>
      <strong>{ROTULO_AMBIENTE[ambiente]}</strong>
      <span>Ambiente de teste: os dados são fictícios e os e-mails não saem para candidatos.</span>
    </div>
  );
}
