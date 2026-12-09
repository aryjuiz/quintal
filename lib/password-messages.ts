/**
 * As respostas de erro das rotas de senha, em palavras de gente. Os códigos
 * vêm do Better Auth, do nosso gancho (PASSWORD_COMPROMISED) e da rota de
 * /conta (SESSION_NOT_FRESH).
 */
const BY_CODE: Record<string, string> = {
  PASSWORD_TOO_SHORT: "A senha precisa de pelo menos 10 caracteres.",
  PASSWORD_TOO_LONG: "A senha pode ter até 128 caracteres.",
  PASSWORD_COMPROMISED: "Essa senha já apareceu num vazamento. Escolha outra.",
  INVALID_PASSWORD: "A senha atual não confere.",
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha não conferem.",
  SESSION_NOT_FRESH:
    "Por segurança, criar a senha pede uma entrada recente. Saia e entre de novo.",
  PASSWORD_ALREADY_SET: "Você já tem senha. Recarregue a página para trocá-la.",
  INVALID_TOKEN: "Este link venceu ou já foi usado. Peça outro.",
};

export const PASSWORD_LIMITED =
  "Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.";
export const PASSWORD_OFFLINE =
  "Não conseguimos falar com o Quintal agora. Confira sua conexão e tente de novo.";
const FALLBACK = "Não deu certo. Tente de novo.";

/** A mensagem para um erro `{ status, code }` de uma rota de senha. */
export function passwordErrorMessage(error: {
  status?: number;
  code?: string;
}): string {
  if (error.status === 429) return PASSWORD_LIMITED;
  return (error.code && BY_CODE[error.code]) || FALLBACK;
}
