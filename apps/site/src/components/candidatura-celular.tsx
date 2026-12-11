import { CANDIDATOS } from "@/conteudo/site";

/** Ilustração da candidatura no celular, feita em HTML para usar fontes e tokens da marca. */
export function CandidaturaCelular() {
  const c = CANDIDATOS.celular;
  return (
    <figure className="celular" role="img" aria-label={c.descricao}>
      <div className="celular__tela" aria-hidden="true">
        <div className="celular__topo">
          <span className="celular__selo">{c.selo}</span>
        </div>
        <p className="celular__vaga">{c.vaga}</p>
        <p className="celular__empresa">{c.empresa}</p>
        {c.campos.map((campo) => (
          <div key={campo.rotulo} className="celular__campo">
            <span>{campo.rotulo}</span>
            <span className="celular__valor">{campo.valor}</span>
          </div>
        ))}
        <div className="celular__arquivo">
          <span className="celular__pdf">PDF</span>
          <span>{c.arquivo}</span>
          <span className="celular__ok" />
        </div>
        <span className="celular__botao">{c.botao}</span>
      </div>
    </figure>
  );
}
