// Normalização de telefone para o padrão internacional E.164 (+55...) (M2, issue #15).

function isValidBrazilNational(digits: string): boolean {
  if (digits.length !== 10 && digits.length !== 11) return false;
  const ddd1 = digits.charCodeAt(0) - 48;
  const ddd2 = digits.charCodeAt(1) - 48;
  // DDDs brasileiros válidos têm dois dígitos entre 1 e 9 (11..99, sem zero).
  if (ddd1 < 1 || ddd1 > 9 || ddd2 < 1 || ddd2 > 9) return false;
  const subscriber = digits.slice(2);
  // Celular (11 dígitos) começa com 9; fixo (10 dígitos) começa entre 2 e 5 (Anatel).
  if (digits.length === 11) {
    if (!/^9[1-9]\d{7}$/.test(subscriber) && !/^90\d{7}$/.test(subscriber)) return false;
  } else {
    if (!/^[2-5]\d{7}$/.test(subscriber)) return false;
  }
  if (/^0+$/.test(subscriber.slice(1))) return false;
  return true;
}

/**
 * Converte um telefone brasileiro (com ou sem máscara/+55) ou internacional (+...)
 * para E.164 (ex.: `(11) 99876-5432` -> `+5511998765432`). Retorna `null` se inválido.
 */
export function normalizePhoneToE164(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("+")) {
    const digits = trimmed.slice(1).replace(/\D/g, "");
    if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
    if (digits.startsWith("55")) {
      const national = digits.slice(2);
      return isValidBrazilNational(national) ? `+55${national}` : null;
    }
    return `+${digits}`;
  }

  let digits = trimmed.replace(/\D/g, "");
  // Remove zero de operadora/interurbano inicial (ex.: 011998765432 -> 11998765432)
  if (digits.startsWith("0") && (digits.length === 11 || digits.length === 12)) {
    digits = digits.slice(1);
  }
  // Remove DDI 55 digitado sem '+' (ex.: 5511998765432)
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }

  if (!isValidBrazilNational(digits)) return null;
  return `+55${digits}`;
}
