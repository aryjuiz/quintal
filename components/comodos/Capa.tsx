import Image from "next/image";

/**
 * A capa real do objeto, na proporção dele. Sem capa, fica o fundo na cor
 * do cômodo (quem chama dá a forma). O texto alternativo diz o que é.
 */
export function Capa({
  src,
  alt,
  width,
  height,
  sizes,
  className,
  priority = false,
}: {
  src: string | null;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (!src) return null;
  return (
    <Image
      className={className}
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      draggable={false}
    />
  );
}
