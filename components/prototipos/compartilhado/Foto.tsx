import { preconnect } from "react-dom";

/**
 * Imagem remota dos protótipos (capas, pôsteres, fotos). O <img> simples
 * evita configurar o otimizador do next/image para domínios de terceiros
 * enquanto as telas são só de referência.
 */
export default function Foto({
  src,
  width,
  height,
  className,
  alt = "",
  eager = false,
}: {
  src: string;
  width: number;
  height: number;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  // Abre a conexão com o servidor das imagens cedo (o React junta as repetidas).
  preconnect(new URL(src).origin);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- protótipo: imagens direto da fonte, com crédito na tela
    <img
      className={className}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      draggable={false}
    />
  );
}
