import { type NextRequest, NextResponse } from "next/server";
import { credencialValida, exigeSenha } from "@/lib/acesso-teste";
import { resolverAmbiente } from "@/lib/ambiente";

/** Protege homologação e previews com senha (docs/ambientes.md). Produção passa direto. */
export function proxy(request: NextRequest) {
  const senha = process.env.ACESSO_TESTE_SENHA;
  if (!exigeSenha(resolverAmbiente(), senha) || !senha) return NextResponse.next();
  if (credencialValida(request.headers.get("authorization"), senha)) return NextResponse.next();
  return new NextResponse("Acesso restrito ao ambiente de teste do Plugse.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Plugse - ambiente de teste", charset="UTF-8"' },
  });
}

export const config = {
  // Tudo, menos arquivos estáticos do Next e a verificação de saúde (monitoramento).
  matcher: ["/((?!_next/static|_next/image|icon.svg|api/saude).*)"],
};
