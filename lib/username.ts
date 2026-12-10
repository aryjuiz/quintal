import { ValidationError } from "infra/errors";

/** Nomes que o Quintal usa em endereços ou como voz própria. */
export const RESERVED_USERNAMES: readonly string[] = [
  "admin",
  "quintal",
  "eu",
  "conta",
  "circulo",
  "novidades",
  "pessoas",
  "diario",
  "busca",
  "comodos",
  "entrar",
  "api",
  "privacidade",
  "termos",
];

const FORMAT = /^[a-z0-9_]{3,20}$/;

export const USERNAME_FORMAT_MESSAGE =
  "Use de 3 a 20 letras sem acento, números ou _.";
export const USERNAME_TAKEN_MESSAGE = "Esse nome não está disponível.";

/** Tira espaços e um @ do começo; Unicode NFC, depois minúsculas. */
export function normalizeUsername(input: string): string {
  const trimmed = input.trim().normalize("NFC");
  const withoutAt = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
  return withoutAt.toLowerCase();
}

/** Normaliza e confere o formato e os nomes reservados. */
export function validateUsername(input: string): string {
  const username = normalizeUsername(input);
  if (!FORMAT.test(username)) {
    throw new ValidationError({ message: USERNAME_FORMAT_MESSAGE });
  }
  if (RESERVED_USERNAMES.includes(username)) {
    throw new ValidationError({ message: USERNAME_TAKEN_MESSAGE });
  }
  return username;
}
