import { buttonClass } from "@plugse/ui";
import Image from "next/image";
import { buildWhatsAppShareUrl, jobQrPath } from "../link-curto";
import { CopyLinkButton } from "./copiar-link";
import s from "./publica.module.css";

export interface BlocoCompartilharProps {
  title: string;
  companyDisplayName: string;
  isConfidential: boolean;
  shortCode: string;
  jobSlug: string;
  shortUrl: string;
  publicUrl?: string;
  heading?: string;
}

/** Cartão de divulgação com link curto, botão WhatsApp (wa.me) e QR Code baixável em PNG. */
export function BlocoCompartilhar({
  title,
  companyDisplayName,
  isConfidential,
  shortCode,
  jobSlug,
  shortUrl,
  publicUrl,
  heading = "Compartilhar esta vaga",
}: BlocoCompartilharProps) {
  const whatsappUrl = buildWhatsAppShareUrl({
    title,
    companyDisplayName,
    isConfidential,
    shareUrl: shortUrl,
  });
  const qrPreviewSrc = jobQrPath(shortCode);
  const qrDownloadHref = jobQrPath(shortCode, { download: true });
  const downloadFilename = isConfidential ? `qr-vaga-${shortCode}.png` : `qr-vaga-${jobSlug}.png`;

  return (
    <section className={s.shareWrap} aria-labelledby="sec-compartilhar">
      <div>
        <h2 id="sec-compartilhar" className={s.sectionTitle}>
          {heading}
        </h2>
        <p className={s.muted}>
          Envie pelo WhatsApp, copie o link curto ou imprima o QR Code para cartazes e vitrines.
        </p>
      </div>

      <div className={s.shareGrid}>
        <div className={s.shareMain}>
          <div className={s.shortLinkBox}>
            <code className={s.shortLinkCode}>{shortUrl}</code>
            <CopyLinkButton url={shortUrl} />
          </div>

          <div className={s.shareButtons}>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "primary", size: "sm" })}
            >
              Compartilhar no WhatsApp
            </a>
            <a
              href={qrDownloadHref}
              download={downloadFilename}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              Baixar QR Code (PNG)
            </a>
            {publicUrl && (
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "ghost", size: "sm" })}
              >
                Abrir anúncio público
              </a>
            )}
          </div>
        </div>

        <div className={s.qrCard}>
          <Image
            unoptimized
            src={qrPreviewSrc}
            alt={`QR Code da vaga ${title}`}
            width={132}
            height={132}
            className={s.qrImage}
          />
        </div>
      </div>
    </section>
  );
}
