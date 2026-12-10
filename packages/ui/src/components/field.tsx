import type { ReactNode } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./icons";

export interface FieldProps {
  /** Rótulo sempre visível. Sem rótulo visível, passe o aria-label no controle. */
  label?: string;
  hint?: string;
  /** Mensagem de erro: diz como corrigir. Substitui a dica. */
  error?: string;
  icon?: IconName;
  className?: string;
  /** O controle: input, select ou textarea. */
  children: ReactNode;
}

export function Field({ label, hint, error, icon, className, children }: FieldProps) {
  const message = error ?? hint;
  return (
    <label className={cx("pl-field", error && "pl-field--error", className)}>
      {label && <span className="pl-field__label">{label}</span>}
      <span className="pl-field__control">
        {icon && <Icon name={icon} />}
        {children}
      </span>
      {message && (
        <span className="pl-field__hint" role={error ? "alert" : undefined}>
          {message}
        </span>
      )}
    </label>
  );
}
