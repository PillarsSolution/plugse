"use client";

import { Button } from "@plugse/ui";
import { useState } from "react";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button variant="secondary" size="sm" onClick={handleCopy} aria-live="polite">
      {copied ? "Link copiado!" : "Copiar link"}
    </Button>
  );
}
