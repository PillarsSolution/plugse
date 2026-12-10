import "server-only";
import { Resend } from "resend";
import type { ProvedorEmail } from "./lista-espera";

/** Provedor da lista de espera sobre o Resend. Só é criado quando há RESEND_API_KEY. */
export function provedorResend(apiKey: string): ProvedorEmail {
  const resend = new Resend(apiKey);
  return {
    async adicionarContato({ email, nome, segmentoId }) {
      const criado = await resend.contacts.create({
        email,
        firstName: nome,
        unsubscribed: false,
        segments: [{ id: segmentoId }],
      });
      if (!criado.error) return;
      // Contato que já existe (inscreveu-se de novo): só garante que está no segmento.
      const adicionado = await resend.contacts.segments.add({ email, segmentId: segmentoId });
      if (adicionado.error) throw new Error(`Resend: ${adicionado.error.name}`);
    },
    async enviar({ de, para, assunto, texto }) {
      const { error } = await resend.emails.send({
        from: de,
        to: para,
        subject: assunto,
        text: texto,
      });
      if (error) throw new Error(`Resend: ${error.name}`);
    },
  };
}
