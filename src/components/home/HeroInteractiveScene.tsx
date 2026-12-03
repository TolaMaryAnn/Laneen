"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import type { Product } from "@/types/store";

interface HotspotSpec {
  id: string;
  slug: string;
  label: string;
  code: string;
  xPct: number;
  yPct: number;
}

const HERO_HOTSPOTS: HotspotSpec[] = [
  {
    id: "hs-lamp",
    slug: "arc-lamp-s2",
    label: "Arc Lamp S2",
    code: "01",
    xPct: 33,
    yPct: 31,
  },
  {
    id: "hs-folio",
    slug: "folio-stand-m1",
    label: "Folio Stand M1",
    code: "02",
    xPct: 60,
    yPct: 50,
  },
  {
    id: "hs-dock",
    slug: "monolith-dock-01",
    label: "Monolith Dock 01",
    code: "03",
    xPct: 43,
    yPct: 65,
  },
  {
    id: "hs-dial",
    slug: "chronos-rotary-dial",
    label: "Chronos Rotary Dial",
    code: "04",
    xPct: 75,
    yPct: 69,
  },
];

export function HeroInteractiveScene({ products }: { products: Product[] }) {
  const { addItem } = useCart();
  const [activeSlug, setActiveSlug] = useState<string>("monolith-dock-01");
  const [isInspectorPinned, setIsInspectorPinned] = useState<boolean>(false);

  const activeHotspot =
    HERO_HOTSPOTS.find((h) => h.slug === activeSlug) ?? HERO_HOTSPOTS[2];
  const activeProduct =
    products.find((p) => p.slug === activeHotspot.slug) ?? products[0];

  if (!activeProduct) return null;
  const primaryVariant = activeProduct.variants[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden border border-ink/15 bg-sand/30">
        <Image
          src="/images/hero/laneen-hero.jpg"
          alt="LANEEN minimalist desk hardware collection on travertine stone"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-cover"
        />

        {/* Interactive Desk Callout Pins */}
        {HERO_HOTSPOTS.map((spot) => {
          const isSelected = spot.slug === activeHotspot.slug;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => {
                setActiveSlug(spot.slug);
                setIsInspectorPinned(true);
              }}
              onMouseEnter={() => setActiveSlug(spot.slug)}
              aria-label={`Inspect ${spot.label}`}
              aria-pressed={isSelected}
              style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border font-mono text-[10px] font-medium transition-all duration-200 cursor-pointer ${
                isSelected
                  ? "border-ivory bg-ink text-ivory scale-110 shadow-lg ring-4 ring-ivory/35"
                  : "border-ink/40 bg-ivory/90 text-ink hover:scale-105 hover:bg-ink hover:text-ivory"
              }`}
            >
              {spot.code}
            </button>
          );
        })}

        {/* Floating Hardware Card (Desktop overlay; below-photo strip on mobile) */}
        <div className="hidden sm:flex absolute bottom-4 left-4 right-4 items-center justify-between gap-4 border border-ink/20 bg-ivory/95 p-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center bg-ink font-mono text-xs text-ivory">
              {activeHotspot.code}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-ink">
                  {activeProduct.name}
                </p>
                <span className="font-mono text-xs font-semibold tabular-nums text-taupe">
                  {formatNGN(primaryVariant.priceNgn)}
                </span>
              </div>
              <p className="truncate text-xs text-charcoal">
                {activeProduct.subtitle} · {primaryVariant.colorName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={primaryVariant.stock <= 0}
              onClick={() => addItem(activeProduct, primaryVariant, 1)}
              className="inline-flex h-9 items-center gap-1.5 border border-ink bg-ink px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-charcoal disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Quick Add</span>
            </button>
            <Link
              href={`/products/${activeProduct.slug}`}
              className="inline-flex h-9 items-center gap-1 border border-ink/25 bg-ivory px-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink hover:border-ink"
            >
              <span>Inspect</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Compact Scene Strip + Pin Selector */}
      <div className="sm:hidden border border-ink/15 bg-sand/20 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {HERO_HOTSPOTS.map((spot) => {
              const selected = spot.slug === activeHotspot.slug;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveSlug(spot.slug)}
                  className={`shrink-0 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer ${
                    selected
                      ? "border-ink bg-ink text-ivory"
                      : "border-ink/20 bg-ivory text-charcoal"
                  }`}
                >
                  {spot.code} · {spot.label.split(" ")[0]}
                </button>
              );
            })}
          </div>
          {isInspectorPinned && (
            <button
              type="button"
              onClick={() => setIsInspectorPinned(false)}
              aria-label="Reset selection"
              className="p-1 text-charcoal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <Link
              href={`/products/${activeProduct.slug}`}
              className="block truncate text-sm font-medium text-ink"
            >
              {activeProduct.name}
            </Link>
            <p className="font-mono text-xs text-taupe">
              {formatNGN(primaryVariant.priceNgn)} · {primaryVariant.colorName}
            </p>
          </div>
          <button
            type="button"
            disabled={primaryVariant.stock <= 0}
            onClick={() => addItem(activeProduct, primaryVariant, 1)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 bg-ink px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ivory disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}

