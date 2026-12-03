"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import type { Product } from "@/types/store";

interface ProductCardProps {
  product: Product;
  badgeText?: string;
  onQuickInspect?: (product: Product, variantId: string) => void;
}

export function ProductCard({
  product,
  badgeText,
  onQuickInspect,
}: ProductCardProps) {
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0].id
  );
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const [showSecondaryAngle, setShowSecondaryAngle] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const activeVariant = hoveredVariantId
    ? product.variants.find((v) => v.id === hoveredVariantId) ?? selectedVariant
    : selectedVariant;

  const hasAltImage = activeVariant.images.length > 1;
  const activeImage =
    showSecondaryAngle && hasAltImage
      ? activeVariant.images[1]
      : activeVariant.images[0] ?? product.variants[0].images[0];

  const isLowStock = activeVariant.stock > 0 && activeVariant.stock <= 5;
  const isOutOfStock = activeVariant.stock <= 0;

  return (
    <article className="group flex flex-col border border-ink/12 bg-ivory transition-colors duration-200 hover:border-taupe/70">
      {/* Product Image Surface */}
      <div
        className="relative aspect-square overflow-hidden bg-sand/20"
        onMouseEnter={() => {
          if (hasAltImage) setShowSecondaryAngle(true);
        }}
        onMouseLeave={() => setShowSecondaryAngle(false)}
      >
        <Link
          href={`/products/${product.slug}?variant=${encodeURIComponent(selectedVariant.id)}`}
          className="block h-full w-full"
          aria-label={`View ${product.name} in ${activeVariant.colorName}`}
        >
          <Image
            src={activeImage}
            alt={`${product.name} in ${activeVariant.colorName}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left editorial badge */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {badgeText && <Badge tone="sand">{badgeText}</Badge>}
          {isOutOfStock ? (
            <Badge tone="neutral">Sold Out</Badge>
          ) : isLowStock ? (
            <Badge tone="taupe">Low Stock</Badge>
          ) : null}
        </div>

        {/* Angle flip dot on touch devices when multiple angles exist */}
        {hasAltImage && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setShowSecondaryAngle((v) => !v);
            }}
            aria-label="Toggle product camera angle"
            className="lg:hidden absolute right-3 top-3 border border-ink/20 bg-ivory/90 px-2 py-1 font-mono text-[10px] uppercase text-ink"
          >
            {showSecondaryAngle ? "02/02" : "01/02"}
          </button>
        )}

        {/* Quick Inspect + Quick Add Controls */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          {onQuickInspect && (
            <button
              type="button"
              onClick={() => onQuickInspect(product, selectedVariant.id)}
              aria-label={`Quick inspect ${product.name}`}
              className="
                inline-flex h-10 w-10 items-center justify-center border border-ink/20 bg-ivory/95
                text-ink backdrop-blur-sm transition-all duration-200
                hover:border-ink hover:bg-ink hover:text-ivory cursor-pointer
                lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 focus-visible:opacity-100
              "
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addItem(product, selectedVariant, 1)}
            aria-label={`Quick add ${product.name} (${selectedVariant.colorName}) to bag`}
            className="
              inline-flex h-10 items-center gap-1.5 border border-ink/20 bg-ivory/95 px-3.5
              text-[11px] font-medium uppercase tracking-[0.12em] text-ink
              backdrop-blur-sm transition-all duration-200
              hover:border-ink hover:bg-ink hover:text-ivory
              disabled:opacity-45 cursor-pointer
              lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 focus-visible:opacity-100
            "
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Product Info + Swatches */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 space-y-3.5">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2.5">
            <Link
              href={`/products/${product.slug}?variant=${encodeURIComponent(selectedVariant.id)}`}
              className="text-base font-medium tracking-[-0.01em] text-ink transition-colors hover:text-taupe"
            >
              {product.name}
            </Link>
            <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-ink">
              {formatNGN(activeVariant.priceNgn)}
            </span>
          </div>
          <p className="text-xs text-charcoal line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        {/* Colour Swatch Switcher */}
        <div className="flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
          <div
            className="flex items-center gap-1"
            role="radiogroup"
            aria-label={`${product.name} colour variations`}
          >
            {product.variants.map((variant) => {
              const isSelected = variant.id === selectedVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Select ${variant.colorName} finish`}
                  onMouseEnter={() => setHoveredVariantId(variant.id)}
                  onMouseLeave={() => setHoveredVariantId(null)}
                  onFocus={() => setHoveredVariantId(variant.id)}
                  onBlur={() => setHoveredVariantId(null)}
                  onClick={() => setSelectedVariantId(variant.id)}
                  className="inline-flex h-8 w-8 items-center justify-center cursor-pointer"
                >
                  <span
                    className={`block h-4 w-4 rounded-[2px] border transition-transform duration-150 ${
                      isSelected
                        ? "scale-110 border-ink ring-1 ring-ink ring-offset-2 ring-offset-ivory"
                        : "border-ink/25 hover:scale-105"
                    }`}
                    style={{ backgroundColor: variant.colorHex }}
                  />
                </button>
              );
            })}
          </div>

          <span className="truncate font-mono text-[11px] text-charcoal">
            {activeVariant.colorName}
          </span>
        </div>
      </div>
    </article>
  );
}
