"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Layers, Plus, Sparkles, Truck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { FREE_LAGOS_THRESHOLD_NGN } from "@/lib/shipping";
import type { Product, ProductVariant } from "@/types/store";

interface PresetSetup {
  id: string;
  label: string;
  tagline: string;
  slugs: string[];
  preferredColor: string;
}

const WORKSPACE_PRESETS: PresetSetup[] = [
  {
    id: "architect",
    label: "Architect Studio",
    tagline: "Heavy lighting + weighted dock + drafting focus dial",
    slugs: ["studio-articulated-lamp", "monolith-dock-01", "chronos-rotary-dial"],
    preferredColor: "Forest Charcoal",
  },
  {
    id: "executive",
    label: "Calm Executive",
    tagline: "Balanced illumination paired with milled charging & tablet stand",
    slugs: ["arc-lamp-s2", "monolith-dock-01", "folio-stand-m1"],
    preferredColor: "Obsidian Ink",
  },
  {
    id: "compact",
    label: "Compact Travel Kit",
    tagline: "Small-footprint magnetic & vertical power for tight desks",
    slugs: ["qi2-charging-cube", "column-dock-mini", "chronos-rotary-dial"],
    preferredColor: "Muted Bronze",
  },
];

const FINISH_FILTERS = [
  "Matched Preset",
  "Obsidian Ink",
  "Muted Bronze",
  "Raw Stone",
  "Forest Charcoal",
] as const;

export function WorkspaceBuilder({ products }: { products: Product[] }) {
  const { addItem } = useCart();

  const [activePresetId, setActivePresetId] = useState<string>("executive");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    WORKSPACE_PRESETS[1].slugs
  );
  const [finishHarmony, setFinishHarmony] = useState<string>("Matched Preset");
  const [bundleAdded, setBundleAdded] = useState(false);

  const applyPreset = (preset: PresetSetup) => {
    setActivePresetId(preset.id);
    setSelectedSlugs(preset.slugs);
    setFinishHarmony(preset.preferredColor);
    setBundleAdded(false);
  };

  const toggleProductSlug = (slug: string) => {
    setActivePresetId("custom");
    setBundleAdded(false);
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const resolvedSelections = useMemo(() => {
    return selectedSlugs
      .map((slug) => {
        const product = products.find((p) => p.slug === slug);
        if (!product) return null;

        let chosenVariant: ProductVariant | undefined;
        if (finishHarmony !== "Matched Preset") {
          chosenVariant = product.variants.find(
            (v) => v.colorName.toLowerCase() === finishHarmony.toLowerCase()
          );
        }
        chosenVariant =
          chosenVariant ??
          product.variants.find((v) => v.stock > 0) ??
          product.variants[0];

        return { product, variant: chosenVariant };
      })
      .filter((x): x is { product: Product; variant: ProductVariant } =>
        Boolean(x)
      );
  }, [selectedSlugs, products, finishHarmony]);

  const totalSetupNgn = resolvedSelections.reduce(
    (sum, item) => sum + item.variant.priceNgn,
    0
  );
  const qualifiesFreeLagos = totalSetupNgn >= FREE_LAGOS_THRESHOLD_NGN;

  const totalWeightGrams = useMemo(() => {
    return resolvedSelections.reduce((sum, { product }) => {
      const weightSpec = product.specifications.find((s) =>
        s.label.toLowerCase().includes("weight")
      );
      if (!weightSpec) return sum + 450;
      const kgMatch = weightSpec.value.match(/([\d.]+)\s*kg/i);
      if (kgMatch) return sum + Math.round(Number(kgMatch[1]) * 1000);
      const gMatch = weightSpec.value.match(/([\d.]+)\s*g/i);
      return sum + (gMatch ? Number(gMatch[1]) : 450);
    }, 0);
  }, [resolvedSelections]);

  const handleAddCompleteSetup = () => {
    if (resolvedSelections.length === 0) return;
    resolvedSelections.forEach(({ product, variant }, idx) => {
      if (variant.stock > 0) {
        addItem(product, variant, 1, {
          openDrawer: idx === resolvedSelections.length - 1,
        });
      }
    });
    setBundleAdded(true);
    setTimeout(() => setBundleAdded(false), 2500);
  };

  return (
    <section className="border-b border-ink/12 bg-sand/20 py-16 sm:py-20 lg:py-24">
      <Container>
        <div className="mb-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Interactive Desk Architect
            </p>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl lg:text-4xl">
              Calibrate a complete desk system
            </h2>
            <p className="text-sm leading-relaxed text-charcoal">
              Start from a studio archetype or toggle individual tools below. Sync finishes
              across every machined object and verify combined desk mass before dispatch.
            </p>
          </div>

          {/* Preset Archetype Switcher */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
            {WORKSPACE_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`shrink-0 h-10 border px-4 text-xs font-medium uppercase tracking-[0.11em] transition-colors cursor-pointer ${
                    active
                      ? "border-ink bg-ink text-ivory"
                      : "border-ink/20 bg-ivory text-charcoal hover:border-taupe hover:text-ink"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Object Toggle Matrix + Finish Harmony */}
          <div className="lg:col-span-7 space-y-6">
            {/* Finish Sync Bar */}
            <div className="border border-ink/15 bg-ivory p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Unified Finish Harmony</span>
                </span>
                <span className="font-mono text-[11px] text-charcoal">
                  {resolvedSelections.length} active objects
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {FINISH_FILTERS.map((fin) => (
                  <button
                    key={fin}
                    type="button"
                    onClick={() => setFinishHarmony(fin)}
                    className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      finishHarmony === fin
                        ? "border-ink bg-sand/40 text-ink font-medium"
                        : "border-ink/15 bg-ivory text-charcoal hover:border-taupe"
                    }`}
                  >
                    {fin}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {products.map((product) => {
                const isSelected = selectedSlugs.includes(product.slug);
                const matchingVar =
                  finishHarmony !== "Matched Preset"
                    ? product.variants.find(
                        (v) =>
                          v.colorName.toLowerCase() ===
                          finishHarmony.toLowerCase()
                      ) ?? product.variants[0]
                    : product.variants[0];

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => toggleProductSlug(product.slug)}
                    aria-pressed={isSelected}
                    className={`flex items-center gap-3.5 border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-ink bg-ivory ring-1 ring-ink"
                        : "border-ink/15 bg-ivory/70 hover:border-taupe"
                    }`}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden border border-ink/12 bg-sand/20">
                      <Image
                        src={matchingVar.images[0]}
                        alt={product.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-ink">
                          {product.name}
                        </p>
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border text-[10px] ${
                            isSelected
                              ? "border-ink bg-ink text-ivory"
                              : "border-ink/25 bg-ivory text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-charcoal truncate">
                        {matchingVar.colorName} · {formatNGN(matchingVar.priceNgn)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Desk Summary + Spec Readout */}
          <div className="lg:col-span-5">
            <div className="border border-ink/20 bg-ivory p-5 sm:p-7 space-y-6">
              <div className="flex items-center justify-between border-b border-ink/12 pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                    Selected Kit
                  </p>
                  <h3 className="text-xl font-medium text-ink mt-0.5">
                    {WORKSPACE_PRESETS.find((p) => p.id === activePresetId)?.label ??
                      "Custom Desk Kit"}
                  </h3>
                </div>
                <Layers className="h-5 w-5 text-taupe" />
              </div>

              {resolvedSelections.length === 0 ? (
                <p className="py-6 text-center text-sm text-charcoal">
                  Select at least one hardware object on the left to calculate your
                  workspace system.
                </p>
              ) : (
                <ul className="divide-y divide-ink/10 max-h-[260px] overflow-y-auto pr-1">
                  {resolvedSelections.map(({ product, variant }) => (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/products/${product.slug}?variant=${encodeURIComponent(
                            variant.id
                          )}`}
                          className="block truncate font-medium text-ink hover:text-taupe"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-charcoal flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-2.5 border border-ink/25"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                          <span>{variant.colorName}</span>
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm tabular-nums text-ink">
                        {formatNGN(variant.priceNgn)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Engineering Readout */}
              <div className="grid grid-cols-2 gap-3 border-y border-ink/12 py-4 text-xs">
                <div>
                  <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                    Combined Mass
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-ink">
                    {(totalWeightGrams / 1000).toFixed(2)} kg anchored
                  </p>
                </div>
                <div>
                  <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                    Lagos Courier
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-ink">
                    {qualifiesFreeLagos ? "Complimentary" : "₦3,500 standard"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-charcoal">
                <Truck className="h-4 w-4 shrink-0 text-taupe" />
                <span>
                  {qualifiesFreeLagos
                    ? "Your configured desk unlocks complimentary Lagos dispatch."
                    : `Add ${formatNGN(
                        Math.max(0, FREE_LAGOS_THRESHOLD_NGN - totalSetupNgn)
                      )} more for free Lagos delivery.`}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                  System Total
                </span>
                <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {formatNGN(totalSetupNgn)}
                </span>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                disabled={resolvedSelections.length === 0}
                onClick={handleAddCompleteSetup}
              >
                <Plus className="h-4 w-4" />
                <span>
                  {bundleAdded
                    ? "Complete Kit Added to Bag"
                    : `Add ${resolvedSelections.length} ${
                        resolvedSelections.length === 1 ? "Object" : "Objects"
                      } to Bag`}
                </span>
              </Button>

              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.1em] text-taupe">
                <span>NGN Paystack · Flutterwave</span>
                <Badge tone="outline">cNGN / USDC Ready</Badge>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

