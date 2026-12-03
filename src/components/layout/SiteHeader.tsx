"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Menu, Search, ShoppingBag, X } from "lucide-react";
import { LaneenLogo } from "@/components/brand/LaneenLogo";
import { Container } from "@/components/ui/Container";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { useCart } from "@/context/CartContext";
import { LANEEN_CATEGORIES } from "@/data/catalog";
import { searchProducts } from "@/lib/catalog";
import { formatNGN } from "@/lib/format";

export function SiteHeader() {
  const router = useRouter();
  const { itemCount, openDrawer } = useCart();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const searchResults = useMemo(
    () => (searchQuery.trim() ? searchProducts(searchQuery).slice(0, 4) : []),
    [searchQuery]
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsCategoriesOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <div className="sticky top-0 z-40 w-full">
      <AnnouncementBar />

      <header className="border-b border-ink/12 bg-ivory/95 backdrop-blur-md">
        <Container className="flex h-[72px] items-center justify-between gap-4">
          {/* Mobile menu button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-11 w-11 -ml-2 items-center justify-center text-ink transition-colors hover:text-taupe cursor-pointer"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Brand Logo */}
          <Link
            href="/"
            aria-label="LANEEN Home"
            className="flex items-center focus-visible:outline-none"
          >
            <LaneenLogo variant="lockup" size="md" />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-9 text-[13px] font-medium uppercase tracking-[0.14em]"
          >
            <Link
              href="/shop"
              className="text-ink transition-colors hover:text-taupe py-2"
            >
              Shop
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setIsCategoriesOpen(true)}
              onMouseLeave={() => setIsCategoriesOpen(false)}
            >
              <button
                type="button"
                onClick={() => setIsCategoriesOpen((prev) => !prev)}
                aria-expanded={isCategoriesOpen}
                className="inline-flex items-center gap-1.5 text-ink transition-colors hover:text-taupe py-2 uppercase cursor-pointer"
              >
                <span>Categories</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    isCategoriesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isCategoriesOpen && (
                <div className="absolute left-0 top-full w-72 border border-ink/15 bg-ivory p-2 shadow-lg">
                  <div className="divide-y divide-ink/10">
                    {LANEEN_CATEGORIES.map((category) => (
                      <Link
                        key={category.slug}
                        href={`/shop?category=${category.slug}`}
                        onClick={() => setIsCategoriesOpen(false)}
                        className="flex items-center justify-between px-3.5 py-3 text-left transition-colors hover:bg-sand/30"
                      >
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                            {category.name}
                          </p>
                          <p className="mt-0.5 text-[11px] normal-case tracking-normal text-charcoal">
                            {category.tagline}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-taupe">
                          {category.productCount}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/about"
              className="text-ink transition-colors hover:text-taupe py-2"
            >
              About
            </Link>

            <Link
              href="/track-order"
              className="text-ink transition-colors hover:text-taupe py-2"
            >
              Track Order
            </Link>
          </nav>

          {/* Right Actions: Search + Bag */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen((prev) => !prev);
                setIsMobileMenuOpen(false);
              }}
              aria-expanded={isSearchOpen}
              aria-label="Search products"
              className="inline-flex h-11 items-center gap-2 px-2.5 text-ink transition-colors hover:text-taupe cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline text-xs font-medium uppercase tracking-[0.14em]">
                Search
              </span>
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping bag, ${itemCount} items`}
              className="inline-flex h-11 items-center gap-2 border border-ink/20 bg-ivory px-3.5 text-ink transition-colors hover:border-ink hover:bg-sand/25 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="font-mono text-xs font-medium tabular-nums">
                {itemCount}
              </span>
            </button>
          </div>
        </Container>

        {/* Expandable Search Panel */}
        {isSearchOpen && (
          <div className="border-t border-ink/12 bg-ivory py-5">
            <Container>
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
                <Search className="h-4 w-4 shrink-0 text-taupe" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search docks, lamps, stands, rotary dials..."
                  className="w-full bg-transparent py-2 text-base sm:text-sm text-ink placeholder:text-charcoal/55 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 border border-ink bg-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-charcoal cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search"
                  className="inline-flex h-9 w-9 items-center justify-center text-charcoal hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {searchQuery.trim() && (
                <div className="mt-4 border-t border-ink/10 pt-4">
                  {searchResults.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {searchResults.map((product) => (
                        <Link
                          key={product.id}
                          href={`/products/${product.slug}`}
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-center gap-3 border border-ink/12 p-2.5 transition-colors hover:border-taupe hover:bg-sand/20"
                        >
                          <div className="relative h-14 w-14 shrink-0 bg-sand/25">
                            <Image
                              src={product.variants[0].images[0]}
                              alt={product.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {product.name}
                            </p>
                            <p className="font-mono text-xs text-taupe tabular-nums">
                              {formatNGN(product.basePriceNgn)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-charcoal">
                      No objects matched &ldquo;{searchQuery}&rdquo;. Try browsing{" "}
                      <Link
                        href="/shop"
                        onClick={() => setIsSearchOpen(false)}
                        className="underline text-ink"
                      >
                        all products
                      </Link>
                      .
                    </p>
                  )}
                </div>
              )}
            </Container>
          </div>
        )}

        {/* Mobile Drawer Menu */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="max-h-[calc(100dvh-105px)] overflow-y-auto border-t border-ink/12 bg-ivory lg:hidden pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            <Container className="py-5 space-y-6">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 border border-ink/20 bg-ivory px-3">
                <Search className="h-4 w-4 shrink-0 text-taupe" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search LANEEN hardware..."
                  className="h-11 w-full bg-transparent text-base text-ink placeholder:text-charcoal/55 focus:outline-none"
                />
                <button
                  type="submit"
                  className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
                >
                  Go
                </button>
              </form>

              <div className="space-y-1">
                <Link
                  href="/shop"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex h-12 items-center justify-between border-b border-ink/10 text-sm font-medium uppercase tracking-[0.14em]"
                >
                  <span>Shop All Objects</span>
                  <span className="font-mono text-xs text-taupe">07</span>
                </Link>
                <Link
                  href="/about"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex h-12 items-center border-b border-ink/10 text-sm font-medium uppercase tracking-[0.14em]"
                >
                  About LANEEN
                </Link>
                <Link
                  href="/track-order"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex h-12 items-center border-b border-ink/10 text-sm font-medium uppercase tracking-[0.14em]"
                >
                  Track Order
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex h-12 items-center border-b border-ink/10 text-sm font-medium uppercase tracking-[0.14em]"
                >
                  Contact
                </Link>
              </div>

              <div>
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-taupe">
                  Categories
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LANEEN_CATEGORIES.map((category) => (
                    <Link
                      key={category.slug}
                      href={`/shop?category=${category.slug}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between border border-ink/15 bg-sand/20 px-4 py-3 text-xs font-medium uppercase tracking-[0.12em]"
                    >
                      <span>{category.name}</span>
                      <span className="font-mono text-taupe">
                        {category.productCount}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </Container>
          </nav>
        )}
      </header>
    </div>
  );
}

