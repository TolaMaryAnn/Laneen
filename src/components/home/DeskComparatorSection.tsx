"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, ShieldCheck, Truck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { calculateShipping, NIGERIAN_STATES } from "@/lib/shipping";
import type { Product } from "@/types/store";

export function DeskComparatorSection({ products }: { products: Product[] }) {
  const { addItem } = useCart();

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([
    "monolith-dock-01",
    "arc-lamp-s2",
    "folio-stand-m1",
  ]);
  const [estimatorState, setEstimatorState] = useState<string>("Lagos");
  const [estimatorAmount, setEstimatorAmount] = useState<number>(185000);

  const toggleCompareProduct = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 2 ? prev.filter((s) => s !== slug) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), slug];
      }
      return [...prev, slug];
    });
  };

  const comparedProducts = useMemo(
    () =>
      selectedSlugs
        .map((s) => products.find((p) => p.slug === s))
        .filter((p): p is Product => Boolean(p)),
    [selectedSlugs, products]
  );

  const shippingQuote = useMemo(
    () => calculateShipping(estimatorState, estimatorAmount),
    [estimatorState, estimatorAmount]
  );

  return (
    <section className="border-b border-ink/12 bg-sand/15 py-16 sm:py-20 lg:py-24">
      <Container className="space-y-14">
        {/* Part 1: Side-by-Side Technical Comparator */}
        <div className="space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Technical Matrix
              </p>
              <h2 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
                Compare objects side by side
              </h2>
            </div>

            <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
              {products.map((prod) => {
                const active = selectedSlugs.includes(prod.slug);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => toggleCompareProduct(prod.slug)}
                    className={`shrink-0 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      active
                        ? "border-ink bg-ink text-ivory"
                        : "border-ink/20 bg-ivory text-charcoal hover:border-taupe"
                    }`}
                  >
                    {prod.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Card Layout (<md) */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {comparedProducts.map((prod) => {
              const primary = prod.variants[0];
              return (
                <div
                  key={prod.id}
                  className="border border-ink/15 bg-ivory p-4 space-y-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-16 w-16 shrink-0 border border-ink/12 bg-sand/20">
                      <Image
                        src={primary.images[0]}
                        alt={prod.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${prod.slug}`}
                        className="block truncate text-base font-medium text-ink"
                      >
                        {prod.name}
                      </Link>
                      <p className="font-mono text-sm font-semibold text-taupe">
                        {formatNGN(prod.basePriceNgn)}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 border-t border-ink/10 pt-3 text-xs">
                    {prod.specifications.slice(0, 4).map((s) => (
                      <div key={s.label}>
                        <dt className="font-mono text-[10px] uppercase text-taupe">
                          {s.label}
                        </dt>
                        <dd className="text-ink mt-0.5">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <button
                    type="button"
                    disabled={primary.stock <= 0}
                    onClick={() => addItem(prod, primary, 1)}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 bg-ink font-mono text-xs uppercase tracking-[0.12em] text-ivory cursor-pointer disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add {primary.colorName}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Desktop Comparison Matrix (md+) */}
          <div className="hidden md:block overflow-x-auto border border-ink/15 bg-ivory">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-ink/12">
                  <th className="w-48 p-5 font-mono text-xs uppercase tracking-[0.14em] text-taupe align-bottom">
                    Specification
                  </th>
                  {comparedProducts.map((prod) => {
                    const v = prod.variants[0];
                    return (
                      <th key={prod.id} className="p-5 border-l border-ink/10 align-top">
                        <div className="flex items-center gap-3.5">
                          <div className="relative h-14 w-14 shrink-0 border border-ink/12 bg-sand/20">
                            <Image
                              src={v.images[0]}
                              alt={prod.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <Link
                              href={`/products/${prod.slug}`}
                              className="text-base font-medium text-ink hover:text-taupe"
                            >
                              {prod.name}
                            </Link>
                            <p className="font-mono text-xs text-taupe mt-0.5">
                              {formatNGN(prod.basePriceNgn)}
                            </p>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 text-xs">
                <tr>
                  <td className="p-4 font-mono uppercase tracking-[0.1em] text-taupe">
                    Discipline
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 border-l border-ink/10 text-ink">
                      {p.categoryName}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-mono uppercase tracking-[0.1em] text-taupe">
                    Available Finishes
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 border-l border-ink/10">
                      <div className="flex flex-wrap items-center gap-2">
                        {p.variants.map((v) => (
                          <span
                            key={v.id}
                            className="inline-flex items-center gap-1.5 text-charcoal"
                          >
                            <span
                              className="h-3 w-3 border border-ink/25"
                              style={{ backgroundColor: v.colorHex }}
                            />
                            <span>{v.colorName}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                {[0, 1, 2, 3].map((specIdx) => (
                  <tr key={specIdx}>
                    <td className="p-4 font-mono uppercase tracking-[0.1em] text-taupe">
                      Key Detail 0{specIdx + 1}
                    </td>
                    {comparedProducts.map((p) => {
                      const spec = p.specifications[specIdx];
                      return (
                        <td
                          key={p.id}
                          className="p-4 border-l border-ink/10 text-charcoal"
                        >
                          {spec ? (
                            <span>
                              <strong className="font-medium text-ink">
                                {spec.label}:
                              </strong>{" "}
                              {spec.value}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="p-4 font-mono uppercase tracking-[0.1em] text-taupe">
                    Add to Bag
                  </td>
                  {comparedProducts.map((p) => {
                    const v = p.variants[0];
                    return (
                      <td key={p.id} className="p-4 border-l border-ink/10">
                        <button
                          type="button"
                          disabled={v.stock <= 0}
                          onClick={() => addItem(p, v, 1)}
                          className="inline-flex h-9 items-center gap-1.5 border border-ink bg-ink px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-charcoal cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add {v.colorName}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Part 2: Live Nigerian Courier & Payment Rails Estimator */}
        <div className="grid grid-cols-1 gap-8 border border-ink/15 bg-ivory p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              <Truck className="h-4 w-4" />
              <span>Nationwide Logistics &amp; Payment Matrix</span>
            </div>
            <h3 className="text-2xl font-medium text-ink">
              Calculate delivery &amp; settlement rails
            </h3>
            <p className="text-sm leading-relaxed text-charcoal">
              Orders ship directly from our Lagos studio. Settle seamlessly via
              Paystack/Flutterwave (NGN cards, transfer, USSD) or on-chain via{" "}
              <span className="font-mono">LaneenCheckoutEscrow</span> (cNGN, USDC,
              USDT, ETH).
            </p>
            <div className="flex items-start gap-2.5 text-xs text-charcoal pt-1">
              <ShieldCheck className="h-4 w-4 shrink-0 text-taupe mt-0.5" />
              <span>
                Zero simulated confirmations: every fiat and blockchain payment is
                cryptographically verified server-side prior to warehouse release.
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 border border-ink/12 bg-sand/20 p-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="calc-state"
                  className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
                >
                  Delivery State
                </label>
                <select
                  id="calc-state"
                  value={estimatorState}
                  onChange={(e) => setEstimatorState(e.target.value)}
                  className="h-11 w-full border border-ink/20 bg-ivory px-3 text-base sm:text-xs font-medium text-ink"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="calc-amount"
                  className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
                >
                  Estimated Order Value (₦)
                </label>
                <input
                  id="calc-amount"
                  type="number"
                  min={10000}
                  step={5000}
                  value={estimatorAmount}
                  onChange={(e) => setEstimatorAmount(Number(e.target.value) || 0)}
                  className="h-11 w-full border border-ink/20 bg-ivory px-3 font-mono text-base sm:text-xs text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 sm:grid-cols-3 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase text-taupe">
                  Courier Zone
                </p>
                <p className="mt-0.5 font-medium text-ink">
                  {shippingQuote.zoneLabel}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-taupe">
                  Estimated Fee
                </p>
                <p className="mt-0.5 font-mono font-semibold text-ink">
                  {shippingQuote.isComplimentary
                    ? "Complimentary (₦0)"
                    : formatNGN(shippingQuote.feeNgn)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-taupe">
                  Dispatch Window
                </p>
                <p className="mt-0.5 font-medium text-ink">
                  {shippingQuote.estimatedDelivery}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

