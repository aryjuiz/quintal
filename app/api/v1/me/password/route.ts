import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { withErrorHandling } from "infra/controller";
import { UnauthorizedError, ValidationError } from "infra/errors";
import { auth } from "lib/auth";
import { FRESH_SESSION_SECONDS, rejectPwnedPassword } from "lib/password";

/**
 * Cria a primeira senha de quem já entrou (pelo link ou pela passkey). O
 * Better Auth só expõe isso no servidor; esta rota põe na frente a mesma
 * regra da passkey: sessão recente, para um cookie roubado não virar senha.
 * Trocar a senha é a rota do Better Auth, que pede a senha atual.
 */
export const POST = withErrorHandling(async (request) => {
  // A mesma barreira das rotas do Better Auth: só a própria página pede.
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json(
      { code: "INVALID_ORIGIN", message: "Pedido de outro endereço." },
      { status: 403 },
    );
  }
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) throw new UnauthorizedError();

  const age = Date.now() - new Date(session.session.createdAt).getTime();
  if (age > FRESH_SESSION_SECONDS * 1000) {
    return Response.json(
      {
        code: "SESSION_NOT_FRESH",
        message: "Saia e entre de novo para criar a senha.",
      },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const newPassword = (body as { newPassword?: unknown } | null)?.newPassword;
  if (typeof newPassword !== "string") {
    throw new ValidationError();
  }

  // Chamada pelo servidor, a rota do Better Auth não passa pelos ganchos
  // `before`: a lista de vazadas é conferida aqui.
  try {
    await rejectPwnedPassword(newPassword);
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return Response.json(error.body, { status: error.statusCode });
  }

  // asResponse: os erros do Better Auth (tamanho, vazada, já tem senha) voltam
  // com o status e o código dele, sem passar pelo log de erro interno.
  return auth.api.setPassword({
    body: { newPassword },
    headers: requestHeaders,
    asResponse: true,
  });
});
