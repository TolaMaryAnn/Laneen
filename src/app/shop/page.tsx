import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import { fetchAllCategories, fetchAllProducts } from "@/lib/store-service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop All Objects",
  description:
    "Browse LANEEN's complete collection of machined desk hardware, balanced task lighting, and tactile tools.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const [params, products, categories] = await Promise.all([
    searchParams,
    fetchAllProducts(),
    fetchAllCategories(),
  ]);

  return (
    <ShopCatalogClient
      products={products}
      categories={categories}
      initialCategory={params.category}
      initialQuery={params.q}
      initialSort={params.sort}
    />
  );
}
