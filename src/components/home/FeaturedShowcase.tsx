"use client";

import { useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Expand,
  Layers,
  Plus,
  Ruler,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import type { Product } from "@/types/store";

interface FeaturedShowcaseProps {
  products: Product[];
}

type InspectorMode = "gallery" | "anatomy" | "scale";
type SurfaceTone = "travertine" | "obsidian";

const ANATOMY_LAYERS = [
  {
    code: "L-01",
    title: "Outer Chassis & Finish",
    specKey: 0,
    note: "Glass-bead blasted anodised exterior calibrated for zero fingerprint retention and uniform matte sheen.",
  },
  {
    code: "L-02",
    title: "Internal Ballast & Structure",
    specKey: 1,
    note: "Center-of-mass balanced base geometry eliminates slipping during single-handed daily device placement.",
  },
  {
    code: "L-03",
    title: "Core Optical / Power Rail",
    specKey: 2,
    note: "Regulated thermal path and serviceable discrete components built to outlast multi-year device cycles.",
  },
  {
    code: "L-04",
    title: "Desk Contact Interface",
    specKey: 3,
    note: "Non-marking natural elastomer and cork base interface protects sealed hardwood, travertine, and steel tables.",
  },
] as const;

export function FeaturedShowcase({ products }: FeaturedShowcaseProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [inspectorMode, setInspectorMode] = useState<InspectorMode>("gallery");
  const [surfaceTone, setSurfaceTone] = useState<SurfaceTone>("travertine");
  const [activeLayerIndex, setActiveLayerIndex] = useState<number>(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const activeProduct = products[activeProductIndex] ?? products[0];
  if (!activeProduct) return null;

  const selectedVariantId =
    selectedVariantByProduct[activeProduct.id] ?? activeProduct.variants[0].id;
  const selectedVariant =
    activeProduct.variants.find((v) => v.id === selectedVariantId) ??
    activeProduct.variants[0];
  const displayVariant = hoveredVariantId
    ? activeProduct.variants.find((v) => v.id === hoveredVariantId) ??
      selectedVariant
    : selectedVariant;

  const galleryImages =
    displayVariant.images.length > 0
      ? displayVariant.images
      : activeProduct.variants[0].images;
  const activeImageSrc =
    galleryImages[activeImageIndex % galleryImages.length] ?? galleryImages[0];

  const handleSelectProduct = (index: number) => {
    const normalized = (index + products.length) % products.length;
    setActiveProductIndex(normalized);
    setHoveredVariantId(null);
    setActiveImageIndex(0);
  };

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantByProduct((prev) => ({
      ...prev,
      [activeProduct.id]: variantId,
    }));
    setActiveImageIndex(0);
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
    if (Math.abs(delta) > 48) {
      if (delta > 0) {
        if (
          galleryImages.length > 1 &&
          activeImageIndex < galleryImages.length - 1
        ) {
          setActiveImageIndex((i) => i + 1);
        } else {
          handleSelectProduct(activeProductIndex + 1);
        }
      } else {
        if (galleryImages.length > 1 && activeImageIndex > 0) {
          setActiveImageIndex((i) => i - 1);
        } else {
          handleSelectProduct(activeProductIndex - 1);
        }
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleBuyNow = () => {
    if (selectedVariant.stock <= 0) return;
    addItem(activeProduct, selectedVariant, 1, { openDrawer: false });
    router.push("/checkout");
  };

  const stockRatio = Math.min(100, Math.round((selectedVariant.stock / 20) * 100));

  return (
    <section
      id="featured-showcase"
      className="border-b border-ink/12 bg-ivory py-16 sm:py-20 lg:py-28"
    >
      <Container>
        {/* Header + Product Selector Tabs */}
        <div className="mb-8 sm:mb-12 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Interactive Hardware Bench
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              Engineered to stay on the desk
            </h2>
          </div>

          {/* Mobile horizontal snap rail -> desktop flex wrap */}
          <div
            className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap"
            role="tablist"
            aria-label="Featured LANEEN objects"
          >
            {products.map((item, idx) => {
              const isSelected = idx === activeProductIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectProduct(idx)}
                  className={`shrink-0 h-11 border px-4 text-xs font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    isSelected
                      ? "border-ink bg-ink text-ivory"
                      : "border-ink/20 bg-ivory text-charcoal hover:border-taupe hover:text-ink"
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive Showcase Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* Left: Multi-Mode Studio Inspection Bench */}
          <div className="lg:col-span-7 space-y-4">
            {/* Mode Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-ink/15 bg-sand/20 p-1.5">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: "gallery", label: "Studio View", icon: Sun },
                    { id: "anatomy", label: "Architecture", icon: Layers },
                    { id: "scale", label: "Dimensions", icon: Ruler },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = inspectorMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setInspectorMode(mode.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.11em] transition-colors cursor-pointer ${
                        active
                          ? "bg-ink text-ivory"
                          : "text-charcoal hover:bg-ivory hover:text-ink"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {inspectorMode === "gallery" && (
                <button
                  type="button"
                  onClick={() =>
                    setSurfaceTone((t) =>
                      t === "travertine" ? "obsidian" : "travertine"
                    )
                  }
                  className="hidden sm:inline-flex items-center gap-1.5 border border-ink/15 bg-ivory px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-charcoal hover:text-ink cursor-pointer"
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-ink/30 ${
                      surfaceTone === "obsidian" ? "bg-ink" : "bg-sand"
                    }`}
                  />
                  <span>
                    {surfaceTone === "travertine" ? "Travertine Frame" : "Dusk Frame"}
                  </span>
                </button>
              )}
            </div>

            {/* Viewport 1: Gallery Mode */}
            {inspectorMode === "gallery" && (
              <>
                <div
                  className={`group relative aspect-square overflow-hidden border transition-colors touch-pan-y ${
                    surfaceTone === "obsidian"
                      ? "border-ink bg-ink p-3 sm:p-5"
                      : "border-ink/15 bg-sand/20"
                  }`}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <div className="relative h-full w-full overflow-hidden">
                    <Image
                      key={activeImageSrc}
                      src={activeImageSrc}
                      alt={`${activeProduct.name} — ${displayVariant.colorName}`}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                  </div>

                  {/* Zoom Trigger */}
                  <button
                    type="button"
                    onClick={() => setIsZoomOpen(true)}
                    aria-label={`Enlarge ${activeProduct.name} image`}
                    className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory cursor-pointer"
                  >
                    <Expand className="h-4 w-4" />
                  </button>

                  {/* Left / Right Navigation + Dots */}
                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(activeProductIndex - 1)}
                        aria-label="Previous featured product"
                        className="inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(activeProductIndex + 1)}
                        aria-label="Next featured product"
                        className="inline-flex h-11 w-11 items-center justify-center border border-ink/20 bg-ivory/90 text-ink backdrop-blur-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory cursor-pointer"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>

                    {galleryImages.length > 1 && (
                      <div className="flex items-center gap-2 border border-ink/15 bg-ivory/90 px-3 py-2 backdrop-blur-sm">
                        {galleryImages.map((img, i) => (
                          <button
                            key={`${img}-${i}`}
                            type="button"
                            onClick={() => setActiveImageIndex(i)}
                            aria-label={`View angle ${i + 1}`}
                            className={`h-2 transition-all cursor-pointer ${
                              activeImageIndex === i
                                ? "w-5 bg-ink"
                                : "w-2 bg-taupe/45 hover:bg-taupe"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Thumbnail Strip */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                    {galleryImages.map((img, i) => (
                      <button
                        key={`${img}-thumb-${i}`}
                        type="button"
                        onClick={() => setActiveImageIndex(i)}
                        aria-label={`Select angle ${i + 1}`}
                        className={`relative h-16 w-16 shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                          activeImageIndex === i
                            ? "border-ink ring-1 ring-ink"
                            : "border-ink/15 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={img}
                          alt={`${activeProduct.name} view ${i + 1}`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>

                  <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
                    0{activeProductIndex + 1} / 0{products.length} · Swipe or tap
                  </span>
                </div>
              </>
            )}

            {/* Viewport 2: Engineering Anatomy Layers */}
            {inspectorMode === "anatomy" && (
              <div className="border border-ink/15 bg-sand/20 p-5 sm:p-8 space-y-6 studio-grid-bg">
                <div className="flex items-center justify-between border-b border-ink/12 pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Sub-Assembly Schematic
                    </p>
                    <h3 className="text-lg font-medium text-ink">
                      {activeProduct.name} · {displayVariant.colorName}
                    </h3>
                  </div>
                  <span
                    className="h-6 w-6 border border-ink/30"
                    style={{ backgroundColor: displayVariant.colorHex }}
                  />
                </div>

                <div className="space-y-2.5">
                  {ANATOMY_LAYERS.map((layer, idx) => {
                    const active = activeLayerIndex === idx;
                    const spec =
                      activeProduct.specifications[layer.specKey] ??
                      activeProduct.specifications[0];
                    return (
                      <button
                        key={layer.code}
                        type="button"
                        onClick={() => setActiveLayerIndex(idx)}
                        className={`w-full border p-4 text-left transition-all cursor-pointer ${
                          active
                            ? "border-ink bg-ivory shadow-sm"
                            : "border-ink/15 bg-ivory/70 hover:border-taupe"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-medium text-ink">
                            {layer.code} — {layer.title}
                          </span>
                          <span className="font-mono text-[11px] text-taupe">
                            {spec?.value ?? "Certified Studio Spec"}
                          </span>
                        </div>
                        {active && (
                          <p className="mt-2 text-xs leading-relaxed text-charcoal">
                            {layer.note}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Viewport 3: Millimeter Scale & Desk Footprint */}
            {inspectorMode === "scale" && (
              <div className="border border-ink/15 bg-ivory p-5 sm:p-8 space-y-6 studio-grid-bg">
                <div className="flex items-center justify-between border-b border-ink/12 pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Desk Scale Reference (Top-Down)
                    </p>
                    <h3 className="text-lg font-medium text-ink">
                      Relative Desk Footprint
                    </h3>
                  </div>
                  <Badge tone="outline">1:2.5 Scale Guide</Badge>
                </div>

                {/* SVG Footprint Diagram */}
                <div className="border border-ink/12 bg-sand/15 p-4 sm:p-6">
                  <svg
                    viewBox="0 0 520 220"
                    className="w-full h-auto"
                    role="img"
                    aria-label="Desk footprint comparison diagram"
                  >
                    {/* Grid rules */}
                    <line
                      x1="20"
                      y1="190"
                      x2="500"
                      y2="190"
                      stroke="#8B7764"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    {/* A5 Notebook Reference */}
                    <rect
                      x="30"
                      y="30"
                      width="148"
                      height="150"
                      fill="#F5F2EC"
                      stroke="#20201E"
                      strokeOpacity="0.25"
                      strokeWidth="1.2"
                    />
                    <text
                      x="42"
                      y="54"
                      fill="#8B7764"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      A5 STUDIO PAD
                    </text>
                    <text
                      x="42"
                      y="70"
                      fill="#343B36"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      148 × 210 mm
                    </text>

                    {/* Active LANEEN Object Footprint */}
                    <rect
                      x="220"
                      y="56"
                      width="115"
                      height="96"
                      fill={displayVariant.colorHex}
                      fillOpacity="0.88"
                      stroke="#20201E"
                      strokeWidth="1.8"
                    />
                    <text
                      x="220"
                      y="44"
                      fill="#20201E"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="monospace"
                    >
                      {activeProduct.name.toUpperCase()}
                    </text>
                    <text
                      x="220"
                      y="170"
                      fill="#343B36"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {activeProduct.specifications.find((s) =>
                        s.label.toLowerCase().includes("dimension") ||
                        s.label.toLowerCase().includes("footprint") ||
                        s.label.toLowerCase().includes("reach")
                      )?.value ?? "Compact Bench Footprint"}
                    </text>

                    {/* Smartphone Reference */}
                    <rect
                      x="410"
                      y="48"
                      width="68"
                      height="132"
                      rx="6"
                      fill="#F5F2EC"
                      stroke="#20201E"
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                    />
                    <text
                      x="417"
                      y="108"
                      fill="#343B36"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      PHONE
                    </text>
                    <text
                      x="417"
                      y="122"
                      fill="#8B7764"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      71×147mm
                    </text>
                  </svg>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-xs">
                  {activeProduct.specifications.map((s) => (
                    <div key={s.label} className="border border-ink/10 bg-sand/15 p-3">
                      <dt className="font-mono text-[10px] uppercase text-taupe">
                        {s.label}
                      </dt>
                      <dd className="mt-1 font-medium text-ink">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {/* Right: Editorial Details, Swatch Selector, Price & Purchase Controls */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="outline">{activeProduct.categoryName}</Badge>
                {displayVariant.stock <= 5 && displayVariant.stock > 0 && (
                  <Badge tone="taupe">Only {displayVariant.stock} left</Badge>
                )}
              </div>

              <h3 className="text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
                {activeProduct.name}
              </h3>

              <p className="text-sm font-medium text-taupe">
                {activeProduct.subtitle}
              </p>

              <div className="flex items-baseline justify-between gap-4 pt-1">
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {formatNGN(displayVariant.priceNgn)}
                </p>
                <span className="font-mono text-xs text-taupe">
                  {displayVariant.sku}
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-charcoal">
              {activeProduct.description}
            </p>

            {/* Finish Swatch Switcher */}
            <div className="space-y-3 border-y border-ink/12 py-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
                  Finish:{" "}
                  <strong className="font-medium text-ink">
                    {displayVariant.colorName}
                  </strong>
                </span>
                <span className="font-mono text-[11px] text-charcoal">
                  {displayVariant.stock > 0
                    ? `${displayVariant.stock} ready in Lagos`
                    : "Restocking"}
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-2.5"
                role="radiogroup"
                aria-label="Select product finish"
              >
                {activeProduct.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Select ${variant.colorName}`}
                      onMouseEnter={() => setHoveredVariantId(variant.id)}
                      onMouseLeave={() => setHoveredVariantId(null)}
                      onFocus={() => setHoveredVariantId(variant.id)}
                      onBlur={() => setHoveredVariantId(null)}
                      onClick={() => handleSelectVariant(variant.id)}
                      className={`inline-flex h-11 items-center gap-2.5 border px-3.5 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "border-ink bg-sand/35 font-medium text-ink"
                          : "border-ink/20 bg-ivory text-charcoal hover:border-taupe"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-[2px] border border-ink/25"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      <span>{variant.colorName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Subtle Inventory Readiness Bar */}
              <div className="space-y-1 pt-1">
                <div className="h-1 w-full bg-sand/40 overflow-hidden">
                  <div
                    className="h-full bg-ink transition-all duration-300"
                    style={{ width: `${stockRatio}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Key Specs Preview */}
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 text-xs">
              {activeProduct.specifications.slice(0, 4).map((spec) => (
                <div key={spec.label} className="space-y-0.5">
                  <dt className="font-mono uppercase tracking-[0.12em] text-taupe">
                    {spec.label}
                  </dt>
                  <dd className="text-charcoal">{spec.value}</dd>
                </div>
              ))}
            </dl>

            {/* Primary Purchase Actions */}
            <div className="space-y-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={selectedVariant.stock <= 0}
                  onClick={() => addItem(activeProduct, selectedVariant, 1)}
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {selectedVariant.stock > 0
                      ? `Add ${selectedVariant.colorName}`
                      : "Sold Out"}
                  </span>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  disabled={selectedVariant.stock <= 0}
                  onClick={handleBuyNow}
                >
                  <Zap className="h-4 w-4" />
                  <span>Instant Checkout</span>
                </Button>
              </div>

              <Link
                href={`/products/${activeProduct.slug}?variant=${encodeURIComponent(
                  selectedVariant.id
                )}`}
                className="block"
              >
                <Button variant="outline" size="md" fullWidth>
                  Open Full Technical Dossier
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Container>

      {/* Enlarged Preview / Zoom Modal */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-3 sm:p-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged view of ${activeProduct.name}`}
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto border border-ivory/20 bg-ivory p-3 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal">
                {activeProduct.name} · {displayVariant.colorName}
              </div>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Close enlarged image"
                className="inline-flex h-10 w-10 items-center justify-center border border-ink/20 text-ink hover:bg-sand/40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative aspect-square w-full overflow-hidden bg-sand/20">
              <Image
                src={activeImageSrc}
                alt={`${activeProduct.name} enlarged in ${displayVariant.colorName}`}
                fill
                sizes="(max-width: 768px) 95vw, 768px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
