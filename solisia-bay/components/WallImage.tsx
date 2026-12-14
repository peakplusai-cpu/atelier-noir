/** Photos fill the tile. The wordmark sits whole on white. */
export function WallImage({ src, alt, logo = false }: { src: string; alt: string; logo?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={logo ? "" : alt} loading="eager" decoding="async" />
  );
}
