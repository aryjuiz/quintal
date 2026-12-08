import Image from "next/image";

/**
 * Imagem remota dos protótipos (capas, pôsteres, fotos). Passa pelo
 * otimizador do next/image: a política de segurança só aceita imagens da
 * própria origem. Os domínios estão em next.config.ts.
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
  return (
    <Image
      className={className}
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={`${width}px`}
      priority={eager}
      draggable={false}
    />
  );
}
