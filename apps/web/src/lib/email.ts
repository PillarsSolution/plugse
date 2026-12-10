import "server-only";
import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Envia e-mail pelo Resend. Sem RESEND_API_KEY fora de produção, escreve o texto no console
 * (é assim que o link mágico aparece no desenvolvimento local). Nunca registra o destinatário.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY não definida. Veja .env.example.");
    }
    // eslint-disable-next-line no-console -- só fora de produção: é como o link de acesso chega no ambiente local
    console.info(`\n[e-mail de desenvolvimento] ${message.subject}\n${message.text}\n`);
    return;
  }
  const from = process.env.EMAIL_FROM ?? "Plugse <nao-responda@plugse.com.br>";
  const { error } = await new Resend(apiKey).emails.send({ from, ...message });
  if (error) throw new Error(`Falha ao enviar e-mail (${error.name}).`);
}
