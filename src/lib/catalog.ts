import { LANEEN_CATEGORIES, LANEEN_PRODUCTS } from "@/data/catalog";
import type { Category, Product } from "@/types/store";

export function getAllProducts(): Product[] {
  return LANEEN_PRODUCTS;
}

export function getFeaturedProducts(): Product[] {
  return LANEEN_PRODUCTS.filter((p) => p.isFeatured);
}

export function getBestSellers(): Product[] {
  return LANEEN_PRODUCTS.filter((p) => p.isBestSeller);
}

export function getNewArrivals(): Product[] {
  return LANEEN_PRODUCTS.filter((p) => p.isNewArrival);
}

export function getRecommendedProducts(limit = 3): Product[] {
  return [...LANEEN_PRODUCTS]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit);
}

export function getProductBySlug(slug: string): Product | undefined {
  return LANEEN_PRODUCTS.find((p) => p.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  const sameCategory = LANEEN_PRODUCTS.filter(
    (p) => p.id !== product.id && p.categorySlug === product.categorySlug
  );
  const others = LANEEN_PRODUCTS.filter(
    (p) => p.id !== product.id && p.categorySlug !== product.categorySlug
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function getAllCategories(): Category[] {
  return LANEEN_CATEGORIES;
}

export function searchProducts(query: string): Product[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return LANEEN_PRODUCTS;
  return LANEEN_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(normalized) ||
      p.subtitle.toLowerCase().includes(normalized) ||
      p.categoryName.toLowerCase().includes(normalized) ||
      p.shortDescription.toLowerCase().includes(normalized)
  );
}

