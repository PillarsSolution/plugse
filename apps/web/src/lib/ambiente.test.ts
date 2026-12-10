import { describe, expect, it } from "vitest";
import { ehProducao, resolverAmbiente, urlBase, variaveisFaltando } from "./ambiente";

describe("resolverAmbiente", () => {
  it("usa APP_ENV quando definido", () => {
    expect(resolverAmbiente({ APP_ENV: "producao", VERCEL_ENV: "production" })).toBe("producao");
    expect(resolverAmbiente({ APP_ENV: "homologacao" })).toBe("homologacao");
    expect(resolverAmbiente({ APP_ENV: "production" })).toBe("producao");
  });

  it("sem APP_ENV, deduz da Vercel e nunca assume produção", () => {
    expect(resolverAmbiente({ VERCEL_ENV: "preview" })).toBe("preview");
    expect(resolverAmbiente({ VERCEL_ENV: "production" })).toBe("homologacao");
    expect(resolverAmbiente({})).toBe("local");
    expect(ehProducao({ VERCEL_ENV: "production" })).toBe(false);
  });

  it("recusa APP_ENV desconhecido", () => {
    expect(() => resolverAmbiente({ APP_ENV: "prod2" })).toThrow(/APP_ENV inválido/);
  });
});

describe("urlBase", () => {
  it("prefere BETTER_AUTH_URL e cai para o endereço da branch no preview", () => {
    expect(urlBase({ BETTER_AUTH_URL: "https://homolog.plugse.com.br" })).toBe(
      "https://homolog.plugse.com.br",
    );
    expect(urlBase({ VERCEL_BRANCH_URL: "plugse-git-x.vercel.app" })).toBe(
      "https://plugse-git-x.vercel.app",
    );
    expect(urlBase({})).toBe("http://localhost:3000");
  });
});

describe("variaveisFaltando", () => {
  it("exige mais em produção do que no preview", () => {
    const base = { DATABASE_URL: "x", BETTER_AUTH_SECRET: "y" };
    expect(variaveisFaltando({ ...base, VERCEL_ENV: "preview" })).toEqual([]);
    expect(variaveisFaltando({ ...base, APP_ENV: "producao" })).toEqual([
      "BETTER_AUTH_URL",
      "RESEND_API_KEY",
      "EMAIL_FROM",
    ]);
  });
});
