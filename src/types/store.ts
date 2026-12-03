export type CategorySlug =
  | "desk-hardware"
  | "lighting-power"
  | "audio-focus"
  | "everyday-carry";

export interface Category {
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  image: string;
  productCount: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  colorName: string;
  colorHex: string;
  priceNgn: number;
  stock: number;
  images: string[];
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  categorySlug: CategorySlug;
  categoryName: string;
  shortDescription: string;
  description: string;
  basePriceNgn: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  popularityScore: number;
  releasedAt: string;
  shippingNote: string;
  variants: ProductVariant[];
  specifications: ProductSpecification[];
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  variantId: string;
  sku: string;
  colorName: string;
  colorHex: string;
  priceNgn: number;
  image: string;
  quantity: number;
  maxStock: number;
}

