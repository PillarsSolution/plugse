import type { MetadataRoute } from "next";
import { SITE } from "@/conteudo/site";
import { sitePodeSerIndexado } from "@/lib/ambiente";

export default function robots(): MetadataRoute.Robots {
  if (!sitePodeSerIndexado()) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE.url}/sitemap.xml` };
}
