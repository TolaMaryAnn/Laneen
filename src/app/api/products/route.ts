import { NextRequest, NextResponse } from "next/server";
import { fetchAllProducts } from "@/lib/store-service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim() ?? "";
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
    const sort = searchParams.get("sort")?.trim() ?? "featured";
    const inStockOnly = searchParams.get("inStock") === "true";

    let products = await fetchAllProducts();

    if (category && category !== "all") {
      products = products.filter((p) => p.categorySlug === category);
    }

    if (q) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    if (inStockOnly) {
      products = products.filter((p) => p.variants.some((v) => v.stock > 0));
    }

    const sorted = [...products];
    if (sort === "newest") {
      sorted.sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
    } else if (sort === "popularity") {
      sorted.sort((a, b) => b.popularityScore - a.popularityScore);
    } else if (sort === "price-asc") {
      sorted.sort((a, b) => a.basePriceNgn - b.basePriceNgn);
    } else if (sort === "price-desc") {
      sorted.sort((a, b) => b.basePriceNgn - a.basePriceNgn);
    }

    return NextResponse.json({ products: sorted, count: sorted.length });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to load products",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

