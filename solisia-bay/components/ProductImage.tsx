import Image from "next/image";
import type { Product } from "@/lib/types";

export type ArtView = "front" | "back" | "detail" | "fabric";

export default function ProductImage({
  product,
  view,
  priority,
}: {
  product: Product;
  view: ArtView;
  colorName?: string;
  priority?: boolean;
  stamp?: string;
}) {
  const photo = view === "front" ? product.media?.front : view === "back" ? product.media?.back : undefined;
  if (!photo) return null;
  if (photo.startsWith("/")) {
    return (
      <Image
        src={photo}
        alt={`${product.name}, ${view}`}
        fill
        sizes="(max-width: 760px) 50vw, 25vw"
        className="art"
        priority={priority}
      />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photo} alt={`${product.name}, ${view}`} className="art" loading={priority ? "eager" : "lazy"} decoding="async" />;
}
