import { allowedImageUrl } from "./csp";
import type { WallPost } from "./promos";
import { isPublished } from "./catalog";
import type { Product } from "./types";

export type WallFrame = {
  key: string;
  image: string;
  caption: string;
  href: string;
};

/** Published wall photos, once each. */
export function wallFrames(posts: WallPost[], products: Product[]): WallFrame[] {
  const live = new Map(products.filter(isPublished).map((product) => [product.slug, product]));
  const frames: WallFrame[] = [];
  for (const post of posts) {
    if (!post.published || !post.image || !allowedImageUrl(post.image)) continue;
    const slug = /^[a-z0-9-]+$/.test(post.slug) ? post.slug : "";
    const product = slug ? live.get(slug) : undefined;
    frames.push({
      key: post.id || post.image,
      image: post.image,
      caption: (post.caption || product?.name || "").slice(0, 180),
      href: product ? `/products/${product.slug}` : "",
    });
  }
  return frames;
}

/** Repeat a short wall so one marquee set is wider than a desktop screen. */
export function marqueeFrames(frames: WallFrame[], minCount = 12): WallFrame[] {
  if (!frames.length) return [];
  const unit = [...frames];
  while (unit.length < minCount) unit.push(...frames);
  return unit;
}

export function isLogoFrame(image: string): boolean {
  return /clack-(wordmark|logo)/i.test(image);
}
