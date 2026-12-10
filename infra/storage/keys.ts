/**
 * Chaves do bucket são caminhos relativos simples (`media/<dono>/<id>/sm.webp`).
 * Recusa o que sairia da raiz do driver local ou confundiria o R2.
 */
export function assertValidKey(key: string): void {
  const valid =
    key.length > 0 &&
    key.length <= 1024 &&
    !key.startsWith("/") &&
    !key.includes("\0") &&
    !key.includes("\\") &&
    key.split("/").every((part, index, parts) => {
      if (part === "." || part === "..") return false;
      // Só o último segmento pode ser vazio (prefixo terminado em "/").
      return part !== "" || index === parts.length - 1;
    });
  if (!valid) throw new Error("Chave de armazenamento inválida.");
}
