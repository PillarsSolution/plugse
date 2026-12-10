"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { initialFormState, type FormState } from "@/lib/form-state";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function SubmitButton({ label, variant }: { label: string; variant: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`pl-btn pl-btn--${variant}`} disabled={pending}>
      {pending ? "Enviando..." : label}
    </button>
  );
}

/** Formulário com server action, botão com estado de envio e mensagem de resultado. */
export function ActionForm({
  action,
  submitLabel,
  variant = "primary",
  className,
  children,
}: {
  action: Action;
  submitLabel: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  className?: string;
  children?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className={className}>
      {children}
      <SubmitButton label={submitLabel} variant={variant} />
      {state.error && (
        <p role="alert" className="pl-form__error">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="pl-form__ok">
          {state.ok}
        </p>
      )}
    </form>
  );
}
