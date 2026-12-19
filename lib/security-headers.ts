/**
 * CSP e cabeçalhos de segurança, aplicados pelo `proxy.ts` em toda resposta.
 *
 * - Scripts só com o nonce da requisição ('strict-dynamic' deixa os bundles
 *   que esses scripts carregam).
 * - Estilos com 'unsafe-inline' e sem nonce: o `motion` escreve `style`
 *   inline, e um nonce em style-src faria o navegador ignorar o
 *   'unsafe-inline'.
 * - Imagens do próprio Quintal: capas e pôsteres passam pelo `/_next/image`,
 *   então nenhuma CDN (mzstatic, dzcdn, Open Library, Wikimedia) entra aqui.
 *   A exceção é o bucket de fotos (`storageOrigin`): a foto privada chega por
 *   um 302 para a URL assinada e sobe por um PUT direto, então a origem dele
 *   entra em img-src e connect-src. Sem ela (driver local), nada muda.
 * - Fontes do `next/font`, servidas pelo próprio Quintal.
 */
export function buildContentSecurityPolicy(
  nonce: string,
  options: { isDev: boolean; storageOrigin?: string | null },
): string {
  const storage = options.storageOrigin ? [options.storageOrigin] : [];
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    // O React usa eval em desenvolvimento para mostrar as pilhas do servidor.
    ...(options.isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' blob: data:", ...storage].join(" "),
    "font-src 'self'",
    ["connect-src 'self'", ...storage].join(" "),
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
    ...(options.isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** Um nonce novo por requisição: um UUID aleatório em base64. */
export function createNonce(): string {
  return btoa(crypto.randomUUID());
}

export const STATIC_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy":
    "geolocation=(), camera=(), microphone=(), browsing-topics=()",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
};
