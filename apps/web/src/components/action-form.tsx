"use client";

import { buttonClass } from "@plugse/ui";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { initialFormState, type FormState } from "@/lib/form-state";
import s from "./action-form.module.css";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function SubmitButton({
  label,
  variant,
  small,
}: {
  label: string;
  variant: Variant;
  small: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={buttonClass({ variant, size: small ? "sm" : "md" })}
      disabled={pending}
    >
      {pending ? "Enviando..." : label}
    </button>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

/** Formulário com server action, botão com estado de envio e mensagem de resultado. */
export function ActionForm({
  action,
  submitLabel,
  variant = "primary",
  layout = "stack",
  children,
}: {
  action: Action;
  submitLabel: string;
  variant?: Variant;
  /** stack: campos empilhados; inline: campos lado a lado; compact: botão pequeno em tabela. */
  layout?: "stack" | "inline" | "compact";
  children?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const layoutClass = layout === "inline" ? s.inline : layout === "compact" ? s.compact : "";
  return (
    <form action={formAction} className={`${s.form} ${layoutClass}`}>
      {children}
      <SubmitButton label={submitLabel} variant={variant} small={layout === "compact"} />
      {state.error && (
        <p role="alert" className={`${s.message} ${s.error}`}>
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className={`${s.message} ${s.ok}`}>
          {state.ok}
        </p>
      )}
    </form>
  );
}
