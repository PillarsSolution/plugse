/** Resultado de uma server action de formulário, mostrado logo abaixo do formulário. */
export interface FormState {
  ok?: string;
  error?: string;
}

export const initialFormState: FormState = {};

export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
