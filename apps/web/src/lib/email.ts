import "server-only";
import { Resend } from "resend";
import { resolverAmbiente } from "./ambiente";
import { decidirEnvio, parseAllowlist } from "./email-politica";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Envia e-mail pelo Resend, conforme o ambiente (veja email-politica.ts):
 * - local sem RESEND_API_KEY: escreve o texto no console (é assim que o link mágico aparece);
 * - preview e homologação: só envia para EMAIL_ALLOWLIST, com o ambiente no assunto;
 * - produção: envia para qualquer um e exige a chave.
 * Nunca registra o destinatário.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const decisao = decidirEnvio({
    ambiente: resolverAmbiente(),
    temChave: Boolean(apiKey),
    para: message.to,
    assunto: message.subject,
    allowlist: parseAllowlist(process.env.EMAIL_ALLOWLIST),
  });

  switch (decisao.tipo) {
    case "erro":
      throw new Error(decisao.mensagem);
    case "console":
      // eslint-disable-next-line no-console -- só fora de produção: é como o link de acesso chega no ambiente local
      console.info(`\n[e-mail de desenvolvimento] ${message.subject}\n${message.text}\n`);
      return;
    case "bloquear":
      // Aviso operacional, sem o destinatário (LGPD).
      console.warn(`[e-mail bloqueado fora da produção] ${message.subject}`);
      return;
    case "enviar": {
      const from = process.env.EMAIL_FROM ?? "Plugse <nao-responda@plugse.com.br>";
      const { error } = await new Resend(apiKey).emails.send({
        from,
        ...message,
        subject: decisao.assunto,
      });
      if (error) throw new Error(`Falha ao enviar e-mail (${error.name}).`);
    }
  }
}
