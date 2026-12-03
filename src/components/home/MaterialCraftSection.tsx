"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Cpu, Layers, Shield } from "lucide-react";
import { Container } from "@/components/ui/Container";
import type { Product } from "@/types/store";

interface MaterialStudy {
  id: string;
  code: string;
  name: string;
  specBadge: string;
  summary: string;
  detail: string;
  tolerance: string;
  finishProcess: string;
  swatchHex: string;
  productSlugs: string[];
}

const MATERIAL_STUDIES: MaterialStudy[] = [
  {
    id: "alu-6061",
    code: "MAT-01",
    name: "Bead-Blasted 6061-T6 Aluminium",
    specBadge: "CNC Milled",
    summary:
      "Machined from solid aerospace billet rather than stamped sheet metal—ensuring crisp zero-radius edges and zero hollow resonance.",
    detail:
      "Each housing undergoes fine #180 glass-bead blasting prior to double architectural anodising so matte surfaces resist fingerprints and micro-abrasions over decades of daily placement.",
    tolerance: "±0.05 mm CNC",
    finishProcess: "18µm Hard Anodise",
    swatchHex: "#D8C9B5",
    productSlugs: ["monolith-dock-01", "folio-stand-m1", "qi2-charging-cube"],
  },
  {
    id: "muted-bronze",
    code: "MAT-02",
    name: "Architectural Muted Bronze Finish",
    specBadge: "Tone Calibrated",
    summary:
      "Warm taupe-bronze electrolytic dye tuned specifically to soften cold glass and brushed laptop chassis on natural wood or stone desks.",
    detail:
      "Unlike spray lacquer coatings that flake along cable ports, bronze chromophore particles seal inside the porous aluminium oxide layer before boiling-water sealing.",
    tolerance: "ΔE < 0.8 Batch",
    finishProcess: "Electrolytic Two-Step",
    swatchHex: "#8B7764",
    productSlugs: ["arc-lamp-s2", "chronos-rotary-dial", "monolith-dock-01"],
  },
  {
    id: "brass-core",
    code: "MAT-03",
    name: "Internal C360 Brass Ballast",
    specBadge: "Single-Hand Lift",
    summary:
      "High-density brass cores press-fitted beneath charging pedestals allow instant one-handed phone undocking without lifting the base.",
    detail:
      "Paired with micro-suction natural elastomer feet, docks stay anchored firmly to sealed timber, marble, or concrete tabletops without leaving sticky adhesives.",
    tolerance: "640g Center-of-Mass",
    finishProcess: "Sealed Ballast Cavity",
    swatchHex: "#C0A068",
    productSlugs: ["monolith-dock-01", "studio-articulated-lamp", "qi2-charging-cube"],
  },
  {
    id: "portuguese-cork",
    code: "MAT-04",
    name: "High-Density Portuguese Cork",
    specBadge: "Silent Contact",
    summary:
      "Acoustic natural cork resting channels cradle anodised tablets and titanium smartphones silently without trapping metal-grit scratches.",
    detail:
      "Sustainably harvested oak bark compressed with bio-resin provides high static friction and warm tactile contrast against cold brushed aluminium frames.",
    tolerance: "3.2 mm Inlay",
    finishProcess: "Matte Wax Seal",
    swatchHex: "#B59B7D",
    productSlugs: ["folio-stand-m1", "column-dock-mini"],
  },
];

export function MaterialCraftSection({ products }: { products: Product[] }) {
  const [activeId, setActiveId] = useState<string>("alu-6061");
  const active =
    MATERIAL_STUDIES.find((m) => m.id === activeId) ?? MATERIAL_STUDIES[0];

  const matchingProducts = products.filter((p) =>
    active.productSlugs.includes(p.slug)
  );

  return (
    <section className="border-b border-ink/12 bg-ivory py-16 sm:py-20 lg:py-24">
      <Container>
        <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6 space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Material Engineering
            </p>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl lg:text-4xl">
              Crafted in alloy, brass, and cork
            </h2>
          </div>
          <p className="lg:col-span-6 text-sm leading-relaxed text-charcoal">
            Every material choice serves mechanical stability, repairability, and quiet
            visual stillness. Select a specification study below to inspect tolerances
            and corresponding hardware.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Material Tabs */}
          <div className="lg:col-span-5 space-y-2.5">
            {MATERIAL_STUDIES.map((mat) => {
              const selected = mat.id === active.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setActiveId(mat.id)}
                  className={`flex w-full items-start gap-4 border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? "border-ink bg-sand/30"
                      : "border-ink/12 bg-ivory hover:border-taupe"
                  }`}
                >
                  <span
                    className="mt-1 h-5 w-5 shrink-0 rounded-[2px] border border-ink/25"
                    style={{ backgroundColor: mat.swatchHex }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-taupe">
                        {mat.code}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-charcoal border border-ink/15 px-2 py-0.5 bg-ivory">
                        {mat.specBadge}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-medium text-ink">
                      {mat.name}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Material Study Panel */}
          <div className="lg:col-span-7 border border-ink/15 bg-sand/20 p-6 sm:p-8 flex flex-col justify-between space-y-7 studio-grid-bg">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/12 pb-4">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                  {active.code} · Specification Dossier
                </span>
                <div className="flex items-center gap-3 font-mono text-xs text-ink">
                  <span>{active.tolerance}</span>
                  <span className="text-taupe">·</span>
                  <span>{active.finishProcess}</span>
                </div>
              </div>

              <h3 className="text-2xl font-medium text-ink sm:text-3xl">
                {active.name}
              </h3>

              <p className="text-base leading-relaxed text-ink">
                {active.summary}
              </p>

              <p className="text-sm leading-relaxed text-charcoal">
                {active.detail}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-ink/12 bg-ivory/90 p-4 text-xs">
              <div className="space-y-1">
                <Compass className="h-3.5 w-3.5 text-taupe" />
                <p className="font-mono text-[10px] uppercase text-taupe">Tolerance</p>
                <p className="font-medium text-ink">{active.tolerance}</p>
              </div>
              <div className="space-y-1">
                <Layers className="h-3.5 w-3.5 text-taupe" />
                <p className="font-mono text-[10px] uppercase text-taupe">Treatment</p>
                <p className="font-medium text-ink">{active.finishProcess}</p>
              </div>
              <div className="space-y-1">
                <Cpu className="h-3.5 w-3.5 text-taupe" />
                <p className="font-mono text-[10px] uppercase text-taupe">Coating</p>
                <p className="font-medium text-ink">Zero peeling plastics</p>
              </div>
              <div className="space-y-1">
                <Shield className="h-3.5 w-3.5 text-taupe" />
                <p className="font-mono text-[10px] uppercase text-taupe">Service</p>
                <p className="font-medium text-ink">24-month warranty</p>
              </div>
            </div>

            {/* Matching Objects */}
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                Objects Featuring This Material
              </p>
              <div className="flex flex-wrap gap-2.5">
                {matchingProducts.map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/products/${prod.slug}`}
                    className="inline-flex items-center gap-2 border border-ink/20 bg-ivory px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ivory"
                  >
                    <span>{prod.name}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

