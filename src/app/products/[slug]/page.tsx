import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { fetchAllProducts, fetchProductBySlug } from "@/lib/store-service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) {
    return { title: "Object Not Found" };
  }
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variant?: string }>;
}) {
  const { slug } = await params;
  const [{ variant }, product, allProducts] = await Promise.all([
    searchParams,
    fetchProductBySlug(slug),
    fetchAllProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const sameCategory = allProducts.filter(
    (p) => p.id !== product.id && p.categorySlug === product.categorySlug
  );
  const others = allProducts.filter(
    (p) => p.id !== product.id && p.categorySlug !== product.categorySlug
  );
  const relatedProducts = [...sameCategory, ...others].slice(0, 3);

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={relatedProducts}
      initialVariantId={variant}
    />
  );
}
