"use client";

import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Expand,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/product/ProductCard";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { calculateShipping, NIGERIAN_STATES } from "@/lib/shipping";
import type { Product } from "@/types/store";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
  initialVariantId?: string;
}

type DetailTab = "specs" | "box" | "care" | "delivery";

export function ProductDetailClient({
  product,
  relatedProducts,
  initialVariantId,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const defaultVariant =
    (initialVariantId &&
      product.variants.find((v) => v.id === initialVariantId)) ||
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant.id
  );
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [isZoomOpen, setIsZoomOpen] = useState<boolean>(false);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<DetailTab>("specs");
  const [estimateState, setEstimateState] = useState<string>("Lagos");
  const [pairAdded, setPairAdded] = useState<boolean>(false);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const displayVariant = hoveredVariantId
    ? product.variants.find((v) => v.id === hoveredVariantId) ?? selectedVariant
    : selectedVariant;

  const galleryImages =
    displayVariant.images.length > 0
      ? displayVariant.images
      : product.variants[0].images;

  const activeImageSrc =
    galleryImages[activeImageIndex % galleryImages.length] ?? galleryImages[0];

  const shippingEstimate = useMemo(
    () => calculateShipping(estimateState, selectedVariant.priceNgn * quantity),
    [estimateState, selectedVariant.priceNgn, quantity]
  );

  const primaryPairing = relatedProducts[0];

  useEffect(() => {
    if (!isZoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsZoomOpen(false);
      if (e.key === "ArrowRight") {
        setActiveImageIndex((i) => (i + 1) % galleryImages.length);
      }
      if (e.key === "ArrowLeft") {
        setActiveImageIndex(
          (i) => (i - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isZoomOpen, galleryImages.length]);

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId(variantId);
    setActiveImageIndex(0);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (selectedVariant.stock <= 0) return;
    addItem(product, selectedVariant, quantity, { openDrawer: true });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    if (selectedVariant.stock <= 0) return;
    addItem(product, selectedVariant, quantity, { openDrawer: false });
    router.push("/checkout");
  };

  const handleAddPairingBundle = () => {
    if (!primaryPairing || selectedVariant.stock <= 0) return;
    const pairVariant =
      primaryPairing.variants.find((v) => v.stock > 0) ??
      primaryPairing.variants[0];
    addItem(product, selectedVariant, 1, { openDrawer: false });
    addItem(primaryPairing, pairVariant, 1, { openDrawer: true });
    setPairAdded(true);
    setTimeout(() => setPairAdded(false), 2000);
  };

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.targetTouches[0]?.clientX ?? null;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: TouchEvent) => {
    touchEndX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const delta = touchStartX.current - touchEndX.current;
    if (Math.abs(delta) > 45 && galleryImages.length > 1) {
      if (delta > 0) {
        setActiveImageIndex((i) => (i + 1) % galleryImages.length);
      } else {
        setActiveImageIndex(
          (i) => (i - 1 + galleryImages.length) % galleryImages.length
        );
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const stockLabel =
    selectedVariant.stock <= 0
      ? "Currently sold out"
      : selectedVariant.stock <= 5
        ? `Low stock · Only ${selectedVariant.stock} remaining`
        : `In stock · ${selectedVariant.stock} units ready`;

  return (
    <>
      <section className="border-b border-ink/12 py-8 sm:py-12 lg:py-20">
        <Container>
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 sm:mb-8 flex items-center gap-2 overflow-hidden font-mono text-[11px] uppercase tracking-[0.14em] text-taupe"
          >
            <Link href="/" className="shrink-0 hover:text-ink transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/shop" className="shrink-0 hover:text-ink transition-colors">
              Shop
            </Link>
            <span>/</span>
            <Link
              href={`/shop?category=${product.categorySlug}`}
              className="hidden sm:inline shrink-0 hover:text-ink transition-colors"
            >
              {product.categoryName}
            </Link>
            <span className="hidden sm:inline">/</span>
            <span className="truncate text-ink">{product.name}</span>
          </nav>

          {/* Main Product Split */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
            {/* Left: Interactive Gallery */}
            <div className="lg:col-span-7 space-y-4">
              <div
                className="group relative aspect-square overflow-hidden border border-ink/15 bg-sand/20 touch-pan-y"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <Image
                  key={activeImageSrc}
                  src={activeImageSrc}
                  alt={`${product.name} — ${displayVariant.colorName} view ${activeImageIndex + 1}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] cursor-zoom-in"
                  onClick={() => setIsZoomOpen(true)}
                />

                {/* Top Badges */}
                <div className="pointer-events-none absolute left-4 top-4 flex gap-2">
                  {product.isBestSeller && <Badge tone="sand">Best Seller</Badge>}
                  {product.isNewArrival && <Badge tone="taupe">New Release</Badge>}
                </div>

                {/* Zoom Trigger */}
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  aria-label="Enlarge product image"
                  className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory cursor-pointer"
                >
                  <Expand className="h-4 w-4" />
                </button>

                {/* Prev/Next & Dots */}
                {galleryImages.length > 1 && (
                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex(
                            (i) =>
                              (i - 1 + galleryImages.length) %
                              galleryImages.length
                          )
                        }
                        aria-label="Previous image"
                        className="inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm hover:bg-ink hover:text-ivory transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex(
                            (i) => (i + 1) % galleryImages.length
                          )
                        }
                        aria-label="Next image"
                        className="inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm hover:bg-ink hover:text-ivory transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 border border-ink/15 bg-ivory/90 px-3 py-2 backdrop-blur-sm">
                      {galleryImages.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`h-2 transition-all cursor-pointer ${
                            activeImageIndex === idx
                              ? "w-5 bg-ink"
                              : "w-2 bg-taupe/45 hover:bg-taupe"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Thumbnail Selector Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Select photo ${idx + 1}`}
                      className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                        activeImageIndex === idx
                          ? "border-ink ring-1 ring-ink"
                          : "border-ink/15 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
                  Tap photo to inspect
                </span>
              </div>

              {/* Desk Pairing Bundle Upsell Strip (visible desktop & mobile cleanly) */}
              {primaryPairing && (
                <div className="border border-ink/15 bg-sand/20 p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative h-14 w-14 shrink-0 border border-ink/12 bg-ivory">
                      <Image
                        src={primaryPairing.variants[0].images[0]}
                        alt={primaryPairing.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-taupe">
                        Frequent Studio Pairing
                      </p>
                      <p className="truncate text-sm font-medium text-ink">
                        Pair with {primaryPairing.name}
                      </p>
                      <p className="font-mono text-xs text-charcoal">
                        +{formatNGN(primaryPairing.variants[0].priceNgn)}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      selectedVariant.stock <= 0 ||
                      primaryPairing.variants[0].stock <= 0
                    }
                    onClick={handleAddPairingBundle}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{pairAdded ? "Pairing Added" : "Add Both to Bag"}</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Right: Purchase Configuration & Rich Specification Tabs */}
            <div className="lg:col-span-5 space-y-7">
              <div className="space-y-2.5 border-b border-ink/12 pb-6">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                  {product.categoryName}
                </p>
                <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
                  {product.name}
                </h1>
                <p className="text-sm font-medium text-charcoal">
                  {product.subtitle}
                </p>
                <div className="flex items-baseline justify-between pt-2">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                    {formatNGN(displayVariant.priceNgn)}
                  </span>
                  <span className="font-mono text-xs text-taupe">
                    SKU: {displayVariant.sku}
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-charcoal">
                {product.description}
              </p>

              {/* Finish Variation Selector */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
                    Finish:{" "}
                    <strong className="font-semibold text-ink">
                      {displayVariant.colorName}
                    </strong>
                  </span>
                  <span className="font-mono text-xs text-charcoal">
                    {stockLabel}
                  </span>
                </div>

                <div
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  role="radiogroup"
                  aria-label="Select product finish"
                >
                  {product.variants.map((variant) => {
                    const isSelected = variant.id === selectedVariant.id;
                    const out = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onMouseEnter={() => setHoveredVariantId(variant.id)}
                        onMouseLeave={() => setHoveredVariantId(null)}
                        onFocus={() => setHoveredVariantId(variant.id)}
                        onBlur={() => setHoveredVariantId(null)}
                        onClick={() => handleSelectVariant(variant.id)}
                        className={`flex h-12 items-center gap-2.5 border px-3.5 text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? "border-ink bg-sand/40 font-semibold text-ink"
                            : "border-ink/20 bg-ivory text-charcoal hover:border-taupe"
                        } ${out ? "opacity-55" : ""}`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-[2px] border border-ink/25"
                          style={{ backgroundColor: variant.colorHex }}
                        />
                        <span className="truncate">{variant.colorName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Primary Purchase Buttons */}
              <div className="space-y-4 border-t border-ink/12 pt-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
                    Quantity
                  </span>
                  <div className="inline-flex items-center border border-ink/25 bg-ivory">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || selectedVariant.stock <= 0}
                      aria-label="Decrease quantity"
                      className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-sand/30 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-12 text-center font-mono text-sm font-medium tabular-nums">
                      {selectedVariant.stock <= 0 ? 0 : quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) =>
                          Math.min(selectedVariant.stock, q + 1)
                        )
                      }
                      disabled={
                        quantity >= selectedVariant.stock ||
                        selectedVariant.stock <= 0
                      }
                      aria-label="Increase quantity"
                      className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-sand/30 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={selectedVariant.stock <= 0}
                    onClick={handleAddToCart}
                  >
                    {selectedVariant.stock <= 0
                      ? "Sold Out"
                      : addedFeedback
                        ? "Added to Bag"
                        : "Add to Cart"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    disabled={selectedVariant.stock <= 0}
                    onClick={handleBuyNow}
                  >
                    Buy Now
                  </Button>
                </div>
              </div>

              {/* Shipping & Warranty Assurance */}
              <div className="space-y-3 border border-ink/12 bg-sand/20 p-4 sm:p-5 text-xs text-charcoal">
                <div className="flex items-start gap-3">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
                  <div className="space-y-0.5">
                    <p className="font-medium text-ink">
                      Lagos &amp; Nationwide Delivery
                    </p>
                    <p>{product.shippingNote}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 border-t border-ink/10 pt-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
                  <div className="space-y-0.5">
                    <p className="font-medium text-ink">
                      24-Month Hardware Warranty
                    </p>
                    <p>
                      Pay via Paystack, Flutterwave (NGN), or verified cNGN / USDC /
                      ETH Smart Contract Escrow.
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Product Dossier Tabs */}
              <div className="border-t border-ink/12 pt-6 space-y-4">
                <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-1.5 border-b border-ink/12 pb-2">
                  {(
                    [
                      { id: "specs", label: "Specifications" },
                      { id: "box", label: "In the Box" },
                      { id: "care", label: "Care & Patina" },
                      { id: "delivery", label: "Courier Fee" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`shrink-0 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.11em] transition-colors cursor-pointer ${
                        activeTab === t.id
                          ? "bg-ink text-ivory"
                          : "bg-sand/25 text-charcoal hover:text-ink"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {activeTab === "specs" && (
                  <dl className="divide-y divide-ink/10 border-y border-ink/10">
                    {product.specifications.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                      >
                        <dt className="font-mono text-xs uppercase tracking-[0.1em] text-taupe">
                          {spec.label}
                        </dt>
                        <dd className="text-sm text-ink sm:text-right break-words">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                {activeTab === "box" && (
                  <ul className="space-y-2.5 border border-ink/12 bg-sand/15 p-4 text-xs text-charcoal">
                    <li className="flex items-center gap-2.5 text-ink font-medium">
                      <Box className="h-3.5 w-3.5 text-taupe" />
                      <span>1 × {product.name} ({selectedVariant.colorName})</span>
                    </li>
                    <li>· Custom moulded recyclable pulp packaging</li>
                    <li>· Braided linen USB-C cable / universal adapter (where applicable)</li>
                    <li>· Serialized Lagos Studio quality &amp; 24-month warranty card</li>
                  </ul>
                )}

                {activeTab === "care" && (
                  <div className="border border-ink/12 bg-sand/15 p-4 text-xs leading-relaxed text-charcoal space-y-2">
                    <p>
                      Anodised 6061-T6 aluminium requires no protective coatings. Wipe
                      monthly using a damp lint-free microfibre cloth without ammonia
                      or abrasive solvents.
                    </p>
                    <p>
                      Natural cork inlays develop a gentle tonal warmth over time; clean
                      lightly with a dry brush.
                    </p>
                  </div>
                )}

                {activeTab === "delivery" && (
                  <div className="border border-ink/12 bg-sand/15 p-4 space-y-3 text-xs">
                    <div className="space-y-1">
                      <label
                        htmlFor="detail-ship-state"
                        className="block font-mono text-[11px] uppercase text-ink"
                      >
                        Calculate Dispatch to State
                      </label>
                      <select
                        id="detail-ship-state"
                        value={estimateState}
                        onChange={(e) => setEstimateState(e.target.value)}
                        className="h-10 w-full border border-ink/20 bg-ivory px-3 text-base sm:text-xs"
                      >
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between border-t border-ink/10 pt-2.5">
                      <span className="text-charcoal">{shippingEstimate.zoneLabel}</span>
                      <span className="font-mono font-semibold text-ink">
                        {shippingEstimate.isComplimentary
                          ? "Complimentary (₦0)"
                          : formatNGN(shippingEstimate.feeNgn)}
                      </span>
                    </div>
                    <p className="text-taupe">
                      Estimated arrival: {shippingEstimate.estimatedDelivery}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Related Objects */}
      <section className="bg-sand/20 py-14 sm:py-16 lg:py-24 pb-28 lg:pb-24">
        <Container>
          <div className="mb-8 sm:mb-10 flex items-end justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Pairings
              </p>
              <h2 className="mt-2 text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
                Related objects
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs font-medium uppercase tracking-[0.14em] text-ink hover:text-taupe transition-colors"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </Container>
      </section>

      {/* Sticky Mobile Bottom Purchase Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-ink/15 bg-ivory/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">
              {product.name} · {selectedVariant.colorName}
            </p>
            <p className="font-mono text-sm font-semibold tabular-nums text-ink">
              {formatNGN(selectedVariant.priceNgn * quantity)}
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={selectedVariant.stock <= 0}
            onClick={handleAddToCart}
            className="shrink-0"
          >
            {selectedVariant.stock <= 0
              ? "Sold Out"
              : addedFeedback
                ? "Added"
                : "Add to Bag"}
          </Button>
        </div>
      </div>

      {/* Lightbox Zoom Modal */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-3 sm:p-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} enlarged gallery`}
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto border border-ivory/20 bg-ivory p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
                {product.name} · {displayVariant.colorName} ({activeImageIndex + 1}/
                {galleryImages.length})
              </span>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Close zoom modal"
                className="inline-flex h-10 w-10 items-center justify-center border border-ink/20 text-ink hover:bg-sand/40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative aspect-square w-full overflow-hidden bg-sand/20">
              <Image
                src={activeImageSrc}
                alt={`${product.name} zoomed in ${displayVariant.colorName}`}
                fill
                sizes="(max-width: 768px) 95vw, 768px"
                className="object-contain"
              />
            </div>
            {galleryImages.length > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setActiveImageIndex(
                      (i) => (i - 1 + galleryImages.length) % galleryImages.length
                    )
                  }
                >
                  Previous Angle
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setActiveImageIndex((i) => (i + 1) % galleryImages.length)
                  }
                >
                  Next Angle
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
