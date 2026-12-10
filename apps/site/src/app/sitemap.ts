import type { MetadataRoute } from "next";
import { SITE } from "@/conteudo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacidade", "/termos"].map((caminho) => ({ url: `${SITE.url}${caminho}` }));
}
