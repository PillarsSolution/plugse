import { cx } from "../cx";

/** Nota de compatibilidade (0 a 100). A barra é decorativa; o número é lido pelo leitor de tela. */
export function MatchScore({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <span className={cx("pl-match", className)}>
      <span className="pl-match__bar" aria-hidden="true">
        <span className="pl-match__fill" style={{ width: `${v}%` }} />
      </span>
      <span className="pl-match__value">{v}%</span>
      {label && <span className="pl-match__label">{label}</span>}
    </span>
  );
}
