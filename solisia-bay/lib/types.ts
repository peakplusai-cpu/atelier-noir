export type Gender = "women" | "men";

/** Missing kind on older catalog rows means apparel. */
export type ProductKind = "apparel" | "magazine";

export type StyleKey = "tee" | "shirt" | "hoodie" | "jacket" | "pants" | "shorts" | "accessory" | "magazine";

export type ArtKind = StyleKey;

export type Finish = "solid" | "rib" | "stripe" | "linen" | "satin";

export type Colorway = { name: string; hex: string };

export type SizeSelector = { key: string; label: string; options: string[] };

export type ChartKey = "women" | "men";

export type ModelRef = {
  label: string;
  heightCm: number;
  weightKg: number;
  wears: string;
};

export type Product = {
  slug: string;
  name: string;
  /** English name. Traditional Chinese uses `name`. */
  nameEn?: string;
  gender: Gender;
  /** Extra storefront categories. A product in both lists is unisex. Magazines use an empty list. */
  genders?: Gender[];
  /** apparel (default) or magazine. */
  kind?: ProductKind;
  style: StyleKey;
  price: number;
  compareAt?: number;
  tagline: string;
  description: string;
  /** English description. Traditional Chinese uses `description`. */
  descriptionEn?: string;
  details: string[];
  care: string[];
  colors: Colorway[];
  selectors: SizeSelector[];
  charts: ChartKey[];
  models: ModelRef[];
  art: ArtKind[];
  finish: Finish;
  bestseller?: boolean;
  isNew?: boolean;
  lookWith: string[];
  media?: { front?: string; back?: string; gallery?: string[]; video?: string };
  /** published is visible on the storefront. Draft is staff-only. */
  status?: "published" | "draft";
  /** Units left, keyed by `color|size label`. Missing inventory means the piece is not stock-tracked. */
  inventory?: Record<string, number>;
  /** Optional select-shop label. */
  brand?: string;
  /** Optional tags such as 滑板 or 街舞. */
  tags?: string[];
};
