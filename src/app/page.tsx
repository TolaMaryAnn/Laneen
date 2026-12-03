import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DeskComparatorSection } from "@/components/home/DeskComparatorSection";
import { FeaturedShowcase } from "@/components/home/FeaturedShowcase";
import { HeroInteractiveScene } from "@/components/home/HeroInteractiveScene";
import { MaterialCraftSection } from "@/components/home/MaterialCraftSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import { StudioFieldNotes } from "@/components/home/StudioFieldNotes";
import { WorkspaceBuilder } from "@/components/home/WorkspaceBuilder";
import { ProductCard } from "@/components/product/ProductCard";
import { fetchAllCategories, fetchAllProducts } from "@/lib/store-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([
    fetchAllProducts(),
    fetchAllCategories(),
  ]);

  const featured = products.filter((p) => p.isFeatured);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 3);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 3);
  const recommendations = [...products]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 3);

  return (
    <>
      {/* 1. Architectural Interactive Hero */}
      <section className="border-b border-ink/12 bg-ivory">
        <Container className="py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-5 space-y-5 sm:space-y-6 pb-1">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-taupe">
                Series 01 · Lagos Studio Release
              </p>
              <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.05]">
                Calm hardware for focused workspaces.
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-charcoal sm:text-lg">
                Machined aluminium docks, counterbalanced task lighting, and tactile
                desk tools engineered in NGN &amp; Web3 smart contract escrow.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link href="/shop" className="sm:w-auto">
                  <Button variant="primary" size="lg" fullWidth>
                    <span>Shop Collection</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#featured-showcase" className="sm:w-auto">
                  <Button variant="outline" size="lg" fullWidth>
                    Inspect Hardware Bench
                  </Button>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroInteractiveScene products={products} />
            </div>
          </div>

          {/* Engineering Telemetry Bar */}
          <div className="mt-10 grid grid-cols-2 gap-3 border-t border-ink/12 pt-6 sm:grid-cols-4 sm:gap-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-taupe">
                Chassis Alloy
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-ink">
                6061-T6 Anodised Billet
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-taupe">
                Lighting Precision
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-ink">
                CRI 97+ · Stepless 2700K
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-taupe">
                Payment Rails
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-ink">
                Paystack · Flutterwave · cNGN
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-taupe">
                Lagos Dispatch
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-ink">
                Same / Next-Day Courier
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. Short Brand Introduction */}
      <section className="border-b border-ink/12 bg-sand/30 py-14 sm:py-20">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Philosophy
              </p>
              <h2 className="mt-2 text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
                Fewer objects, machined properly.
              </h2>
            </div>
            <div className="lg:col-span-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-charcoal">
                Every LANEEN piece starts with a single question: how can an everyday
                desk tool stay silent, weighted, and dependable ten years from now?
                We pair solid bead-blasted aluminium, warm bronze anodising, and
                natural cork so your workspace feels composed rather than crowded.
              </p>
              <Link
                href="/about"
                className="inline-flex shrink-0 self-start items-center gap-2 border-b border-ink pb-1 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:border-taupe hover:text-taupe"
              >
                <span>Our Story</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* 3. Multi-Mode Interactive Product Showcase Bench */}
      <FeaturedShowcase products={featured} />

      {/* 4. Interactive Workspace Desk Configurator */}
      <WorkspaceBuilder products={products} />

      {/* 5. Shop by Category */}
      <section className="border-b border-ink/12 bg-ivory py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Categories
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-ink">
                Shop by discipline
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink hover:text-taupe transition-colors"
            >
              <span>View Full Catalogue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/shop?category=${category.slug}`}
                className="group flex flex-col border border-ink/12 bg-ivory transition-colors duration-200 hover:border-taupe"
              >
                <div className="relative aspect-[4/3] overflow-hidden border-b border-ink/10 bg-sand/20">
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5 space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-medium text-ink">
                        {category.name}
                      </h3>
                      <span className="font-mono text-xs text-taupe">
                        0{category.productCount}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-charcoal">
                      {category.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink group-hover:text-taupe transition-colors">
                    <span>Explore</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* 6. Material Craft & Engineering Anatomy */}
      <MaterialCraftSection products={products} />

      {/* 7. Best Sellers */}
      <section className="border-b border-ink/12 bg-sand/20 py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Most Chosen
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-ink">
                Best sellers
              </h2>
            </div>
            <Link
              href="/shop?sort=popularity"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink hover:text-taupe transition-colors"
            >
              <span>Shop Best Sellers</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bestSellers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badgeText="Best Seller"
              />
            ))}
          </div>
        </Container>
      </section>

      {/* 8. New Arrivals */}
      <section className="border-b border-ink/12 bg-ivory py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Latest Batch
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-ink">
                New arrivals
              </h2>
            </div>
            <Link
              href="/shop?sort=newest"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink hover:text-taupe transition-colors"
            >
              <span>View Latest</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badgeText="New Arrival"
              />
            ))}
          </div>
        </Container>
      </section>

      {/* 9. Interactive Spec Comparator & Nigerian Shipping Estimator */}
      <DeskComparatorSection products={products} />

      {/* 10. Curated Desk Pairings */}
      <section className="border-b border-ink/12 bg-ivory py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Curated Desk Pairings
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-ink">
                Recommended for daily workflow
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink hover:text-taupe transition-colors"
            >
              <span>Shop All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </Container>
      </section>

      {/* 11. Studio Field Notes */}
      <StudioFieldNotes />

      {/* 12. Newsletter Subscription */}
      <NewsletterSection />
    </>
  );
}
