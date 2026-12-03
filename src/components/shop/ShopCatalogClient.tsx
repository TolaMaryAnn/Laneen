"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/product/ProductCard";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import type { Category, Product } from "@/types/store";

type SortOption =
  | "featured"
  | "newest"
  | "popularity"
  | "price-asc"
  | "price-desc";
type PriceRangeId = "all" | "under-100k" | "100k-200k" | "over-200k";

const PRICE_RANGES: Array<{
  id: PriceRangeId;
  label: string;
  min: number;
  max: number;
}> = [
  { id: "all", label: "All Prices", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "under-100k", label: "Under ₦100,000", min: 0, max: 99999 },
  { id: "100k-200k", label: "₦100,000 – ₦200,000", min: 100000, max: 200000 },
  {
    id: "over-200k",
    label: "Over ₦200,000",
    min: 200001,
    max: Number.POSITIVE_INFINITY,
  },
];

const FINISH_CHIPS = [
  { label: "All Finishes", value: "all", hex: null },
  { label: "Raw Stone", value: "Raw Stone", hex: "#D8C9B5" },
  { label: "Obsidian Ink", value: "Obsidian Ink", hex: "#20201E" },
  { label: "Muted Bronze", value: "Muted Bronze", hex: "#8B7764" },
  { label: "Forest Charcoal", value: "Forest Charcoal", hex: "#343B36" },
] as const;

const PAGE_SIZE = 6;

interface ShopCatalogClientProps {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
  initialQuery?: string;
  initialSort?: string;
}

export function ShopCatalogClient({
  products,
  categories,
  initialCategory = "all",
  initialQuery = "",
  initialSort = "featured",
}: ShopCatalogClientProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    categories.some((c) => c.slug === initialCategory) ? initialCategory : "all"
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>(
    (["featured", "newest", "popularity", "price-asc", "price-desc"].includes(
      initialSort
    )
      ? initialSort
      : "featured") as SortOption
  );
  const [priceRange, setPriceRange] = useState<PriceRangeId>("all");
  const [finishFilter, setFinishFilter] = useState<string>("all");
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);

  // Quick Inspect modal state
  const [inspecting, setInspecting] = useState<{
    product: Product;
    variantId: string;
  } | null>(null);

  useEffect(() => {
    setSelectedCategory(
      categories.some((c) => c.slug === initialCategory) ? initialCategory : "all"
    );
  }, [initialCategory, categories]);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (
      ["featured", "newest", "popularity", "price-asc", "price-desc"].includes(
        initialSort
      )
    ) {
      setSortBy(initialSort as SortOption);
    }
  }, [initialSort]);

  const syncUrlParams = (
    nextCategory: string,
    nextQuery: string,
    nextSort: SortOption
  ) => {
    const params = new URLSearchParams();
    if (nextCategory !== "all") params.set("category", nextCategory);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextSort !== "featured") params.set("sort", nextSort);
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const range =
      PRICE_RANGES.find((r) => r.id === priceRange) ?? PRICE_RANGES[0];

    const list = products.filter((product) => {
      if (
        selectedCategory !== "all" &&
        product.categorySlug !== selectedCategory
      ) {
        return false;
      }

      if (q) {
        const matchesText =
          product.name.toLowerCase().includes(q) ||
          product.subtitle.toLowerCase().includes(q) ||
          product.categoryName.toLowerCase().includes(q) ||
          product.shortDescription.toLowerCase().includes(q) ||
          product.variants.some((v) => v.colorName.toLowerCase().includes(q));
        if (!matchesText) return false;
      }

      if (finishFilter !== "all") {
        const hasFinish = product.variants.some(
          (v) => v.colorName.toLowerCase() === finishFilter.toLowerCase()
        );
        if (!hasFinish) return false;
      }

      if (
        product.basePriceNgn < range.min ||
        product.basePriceNgn > range.max
      ) {
        return false;
      }

      if (onlyInStock && product.variants.every((v) => v.stock <= 0)) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "newest":
        sorted.sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
        break;
      case "popularity":
        sorted.sort((a, b) => b.popularityScore - a.popularityScore);
        break;
      case "price-asc":
        sorted.sort((a, b) => a.basePriceNgn - b.basePriceNgn);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.basePriceNgn - a.basePriceNgn);
        break;
      case "featured":
      default:
        sorted.sort((a, b) => {
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          return b.popularityScore - a.popularityScore;
        });
    }
    return sorted;
  }, [
    products,
    selectedCategory,
    searchQuery,
    finishFilter,
    priceRange,
    onlyInStock,
    sortBy,
  ]);

  const visibleProducts = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAndSorted.length;

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const hasActiveFilters =
    selectedCategory !== "all" ||
    searchQuery.trim() !== "" ||
    finishFilter !== "all" ||
    priceRange !== "all" ||
    onlyInStock;

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setPriceRange("all");
    setFinishFilter("all");
    setOnlyInStock(false);
    setSortBy("featured");
    setVisibleCount(PAGE_SIZE);
    router.replace("/shop", { scroll: false });
  };

  const inspectVariant = inspecting
    ? inspecting.product.variants.find((v) => v.id === inspecting.variantId) ??
      inspecting.product.variants[0]
    : null;

  return (
    <section className="py-10 sm:py-14 lg:py-20">
      <Container>
        {/* Editorial Shop Header */}
        <div className="border-b border-ink/12 pb-8 sm:pb-10">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-taupe">
            LANEEN Catalogue
          </p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
                {activeCategoryObj ? activeCategoryObj.name : "All Objects"}
              </h1>
              <p className="text-sm leading-relaxed text-charcoal sm:text-base">
                {activeCategoryObj
                  ? activeCategoryObj.description
                  : "Precision desk hardware, balanced task lighting, and tactile instruments priced in NGN."}
              </p>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
              Showing {visibleProducts.length} of {filteredAndSorted.length}{" "}
              {filteredAndSorted.length === 1 ? "object" : "objects"}
            </p>
          </div>
        </div>

        {/* Finish Quick-Filter Rail (scrollable cleanly on phones) */}
        <div className="mt-6 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
          {FINISH_CHIPS.map((chip) => {
            const active = finishFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => {
                  setFinishFilter(chip.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`inline-flex shrink-0 items-center gap-2 border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                  active
                    ? "border-ink bg-ink text-ivory"
                    : "border-ink/15 bg-ivory text-charcoal hover:border-taupe"
                }`}
              >
                {chip.hex && (
                  <span
                    className="h-3 w-3 rounded-[1px] border border-ivory/40"
                    style={{ backgroundColor: chip.hex }}
                  />
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Sort + Mobile Filter Toggle Bar */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setVisibleCount(PAGE_SIZE);
                syncUrlParams(selectedCategory, val, sortBy);
              }}
              aria-label="Search objects"
              placeholder="Search by object, finish, or discipline..."
              className="h-11 w-full border border-ink/20 bg-ivory pl-10 pr-9 text-base sm:text-sm text-ink placeholder:text-charcoal/55 focus:border-ink focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  syncUrlParams(selectedCategory, "", sortBy);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-charcoal hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              aria-expanded={showMobileFilters}
              className="inline-flex h-11 items-center gap-2 border border-ink/20 bg-ivory px-4 text-xs font-medium uppercase tracking-[0.12em] text-ink lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-taupe" />
              <span>{showMobileFilters ? "Hide Filters" : "Filters"}</span>
            </button>

            <div className="flex items-center gap-2">
              <label
                htmlFor="shop-sort"
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal"
              >
                Sort:
              </label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => {
                  const next = e.target.value as SortOption;
                  setSortBy(next);
                  syncUrlParams(selectedCategory, searchQuery, next);
                }}
                className="h-11 border border-ink/20 bg-ivory px-3 text-base sm:text-xs font-medium uppercase tracking-[0.08em] text-ink focus:border-ink focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="popularity">Most Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Content: Sidebar Filters + Product Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:gap-10 lg:grid-cols-12">
          <aside
            className={`lg:col-span-3 space-y-7 ${
              showMobileFilters ? "block" : "hidden lg:block"
            }`}
          >
            {/* Category Filter */}
            <div className="space-y-3 border-t border-ink/12 pt-5">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Category
              </h2>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setVisibleCount(PAGE_SIZE);
                    syncUrlParams("all", searchQuery, sortBy);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    selectedCategory === "all"
                      ? "bg-ink text-ivory font-medium"
                      : "text-charcoal hover:bg-sand/35 hover:text-ink"
                  }`}
                >
                  <span>All Objects</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {products.length}
                  </span>
                </button>
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.slug);
                        setVisibleCount(PAGE_SIZE);
                        syncUrlParams(cat.slug, searchQuery, sortBy);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                        isActive
                          ? "bg-ink text-ivory font-medium"
                          : "text-charcoal hover:bg-sand/35 hover:text-ink"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[11px] opacity-80">
                        {cat.productCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Filter */}
            <div className="space-y-3 border-t border-ink/12 pt-5">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Price (NGN)
              </h2>
              <div className="space-y-1.5">
                {PRICE_RANGES.map((range) => {
                  const isSelected = priceRange === range.id;
                  return (
                    <button
                      key={range.id}
                      type="button"
                      onClick={() => {
                        setPriceRange(range.id);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className={`flex w-full items-center justify-between border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "border-ink bg-sand/35 font-medium text-ink"
                          : "border-ink/12 bg-ivory text-charcoal hover:border-taupe"
                      }`}
                    >
                      <span>{range.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Availability Toggle */}
            <div className="space-y-3 border-t border-ink/12 pt-5">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Availability
              </h2>
              <label className="flex items-center gap-3 text-xs text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => {
                    setOnlyInStock(e.target.checked);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="h-4 w-4 accent-ink cursor-pointer"
                />
                <span>In stock &amp; ready to ship</span>
              </label>
            </div>

            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                fullWidth
                onClick={handleResetFilters}
              >
                Reset All Filters
              </Button>
            )}
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {visibleProducts.length === 0 ? (
              <div className="border border-ink/15 bg-sand/20 p-8 sm:p-12 text-center space-y-5">
                <div className="space-y-2">
                  <h3 className="text-xl font-medium text-ink">
                    No objects match your selection
                  </h3>
                  <p className="text-sm text-charcoal">
                    Try clearing one of your active filters or broadening your
                    search term.
                  </p>
                </div>
                <Button variant="primary" size="md" onClick={handleResetFilters}>
                  View All Objects
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      badgeText={
                        product.isBestSeller
                          ? "Best Seller"
                          : product.isNewArrival
                            ? "New"
                            : undefined
                      }
                      onQuickInspect={(p, variantId) =>
                        setInspecting({ product: p, variantId })
                      }
                    />
                  ))}
                </div>

                {/* Pagination / Load More */}
                <div className="mt-10 sm:mt-12 flex flex-col items-center justify-between gap-4 border-t border-ink/12 pt-8 sm:flex-row">
                  <p className="font-mono text-xs text-charcoal text-center sm:text-left">
                    Displaying {visibleProducts.length} of{" "}
                    {filteredAndSorted.length} objects · Base pricing from{" "}
                    {formatNGN(
                      Math.min(...filteredAndSorted.map((p) => p.basePriceNgn))
                    )}
                  </p>
                  {hasMore && (
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    >
                      Load More Objects (
                      {filteredAndSorted.length - visibleProducts.length} remaining)
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </Container>

      {/* Quick Inspect Hardware Modal */}
      {inspecting && inspectVariant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-3 sm:p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick inspect ${inspecting.product.name}`}
          onClick={() => setInspecting(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto border border-ink/20 bg-ivory p-5 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink/12 pb-3 mb-5">
              <Badge tone="outline">{inspecting.product.categoryName}</Badge>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Close quick inspect"
                className="inline-flex h-9 w-9 items-center justify-center border border-ink/20 text-ink hover:bg-sand/30 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <div className="relative aspect-square overflow-hidden border border-ink/15 bg-sand/20">
                  <Image
                    src={inspectVariant.images[0]}
                    alt={`${inspecting.product.name} in ${inspectVariant.colorName}`}
                    fill
                    sizes="(max-width: 640px) 90vw, 240px"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="sm:col-span-7 space-y-4">
                <div>
                  <h3 className="text-2xl font-medium text-ink">
                    {inspecting.product.name}
                  </h3>
                  <p className="text-xs text-taupe mt-0.5">
                    {inspecting.product.subtitle}
                  </p>
                  <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-ink">
                    {formatNGN(inspectVariant.priceNgn)}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-charcoal">
                  {inspecting.product.description}
                </p>

                <div className="flex flex-wrap gap-2">
                  {inspecting.product.variants.map((v) => {
                    const active = v.id === inspectVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          setInspecting({
                            product: inspecting.product,
                            variantId: v.id,
                          })
                        }
                        className={`inline-flex h-9 items-center gap-2 border px-3 text-xs cursor-pointer ${
                          active
                            ? "border-ink bg-sand/35 font-medium text-ink"
                            : "border-ink/15 bg-ivory text-charcoal"
                        }`}
                      >
                        <span
                          className="h-3 w-3 border border-ink/25"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        <span>{v.colorName}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    fullWidth
                    disabled={inspectVariant.stock <= 0}
                    onClick={() => {
                      addItem(inspecting.product, inspectVariant, 1);
                      setInspecting(null);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {inspectVariant.stock > 0
                        ? `Add ${inspectVariant.colorName}`
                        : "Sold Out"}
                    </span>
                  </Button>
                  <Link
                    href={`/products/${inspecting.product.slug}?variant=${encodeURIComponent(
                      inspectVariant.id
                    )}`}
                    onClick={() => setInspecting(null)}
                    className="sm:shrink-0"
                  >
                    <Button variant="outline" size="md" fullWidth>
                      Full Specs
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
