import { NextResponse, type NextRequest } from "next/server";
import { storageOrigin } from "infra/storage/origin";
import {
  buildContentSecurityPolicy,
  createNonce,
  STATIC_SECURITY_HEADERS,
} from "lib/security-headers";

/**
 * Gera um nonce por requisição e põe a CSP na requisição (o Next lê dali o
 * nonce e o aplica nos próprios scripts) e na resposta, junto com os
 * cabeçalhos estáticos. A origem do bucket de fotos vem do ambiente, sem
 * `getStorage()`: uma variável faltando não pode derrubar o site. As páginas
 * já são dinâmicas: o layout raiz lê o cookie do tema.
 */
export function proxy(request: NextRequest): NextResponse {
  const csp = buildContentSecurityPolicy(createNonce(), {
    isDev: process.env.NODE_ENV === "development",
    storageOrigin: storageOrigin(),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  for (const [name, value] of Object.entries(STATIC_SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
