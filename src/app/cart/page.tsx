"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { FREE_LAGOS_THRESHOLD_NGN } from "@/lib/shipping";

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotalNgn,
    isHydrated,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const remainingForFreeLagos = Math.max(0, FREE_LAGOS_THRESHOLD_NGN - subtotalNgn);
  const progressPct = Math.min(
    100,
    Math.round((subtotalNgn / FREE_LAGOS_THRESHOLD_NGN) * 100)
  );

  return (
    <section className="py-14 lg:py-20">
      <Container>
        <div className="flex flex-col gap-3 border-b border-ink/12 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Bag Overview
            </p>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              Shopping Bag ({isHydrated ? itemCount : 0})
            </h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="self-start font-mono text-xs uppercase tracking-[0.12em] text-charcoal underline decoration-ink/30 underline-offset-4 hover:text-ink cursor-pointer"
            >
              Clear Bag
            </button>
          )}
        </div>

        {!isHydrated ? (
          <div className="mt-10 border border-ink/12 bg-sand/15 p-12 text-center text-sm text-charcoal">
            Loading your bag...
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 border border-ink/15 bg-sand/20 p-12 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border border-ink/15 bg-ivory">
              <ShoppingBag className="h-5 w-5 text-taupe" />
            </div>
            <div className="space-y-1.5">
              <p className="text-lg font-medium text-ink">
                Your shopping bag is currently empty
              </p>
              <p className="text-sm text-charcoal">
                Explore machined docks, lamps, and focus hardware crafted for everyday calm.
              </p>
            </div>
            <Link href="/shop" className="inline-block">
              <Button variant="primary" size="lg">
                <span>Continue Shopping</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Cart Line Items */}
            <div className="lg:col-span-8 space-y-6">
              {/* Free Lagos Dispatch Meter */}
              <div className="border border-ink/12 bg-sand/20 p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink">
                    {remainingForFreeLagos === 0
                      ? "Your bag qualifies for complimentary Lagos delivery."
                      : `Add ${formatNGN(remainingForFreeLagos)} more to unlock complimentary Lagos delivery.`}
                  </span>
                  <span className="font-mono text-taupe">{progressPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-ivory border border-ink/10 overflow-hidden">
                  <div
                    className="h-full bg-ink transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <ul className="divide-y divide-ink/12 border-y border-ink/12">
                {items.map((item) => (
                  <li
                    key={item.variantId}
                    className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/products/${item.slug}?variant=${encodeURIComponent(
                        item.variantId
                      )}`}
                      className="relative h-28 w-28 shrink-0 overflow-hidden border border-ink/12 bg-sand/20"
                    >
                      <Image
                        src={item.image}
                        alt={`${item.name} in ${item.colorName}`}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1.5 min-w-0">
                        <Link
                          href={`/products/${item.slug}?variant=${encodeURIComponent(
                            item.variantId
                          )}`}
                          className="text-base font-medium text-ink hover:text-taupe transition-colors"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal">
                          <span
                            className="inline-block h-3 w-3 border border-ink/25"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <span>{item.colorName}</span>
                          <span className="text-ink/25">·</span>
                          <span className="font-mono text-[11px] text-taupe">
                            {item.sku}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-charcoal">
                          Unit: {formatNGN(item.priceNgn)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-6 sm:justify-end">
                        <div className="inline-flex items-center border border-ink/25 bg-ivory">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity - 1)
                            }
                            aria-label={`Decrease ${item.name} quantity`}
                            className="inline-flex h-10 w-10 items-center justify-center text-ink hover:bg-sand/30 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-10 text-center font-mono text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity + 1)
                            }
                            disabled={item.quantity >= item.maxStock}
                            aria-label={`Increase ${item.name} quantity`}
                            className="inline-flex h-10 w-10 items-center justify-center text-ink hover:bg-sand/30 disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[96px]">
                          <p className="font-mono text-sm font-semibold tabular-nums text-ink">
                            {formatNGN(item.priceNgn * item.quantity)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          aria-label={`Remove ${item.name} (${item.colorName})`}
                          className="p-2 text-charcoal/70 transition-colors hover:text-ink cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Order Summary Card */}
            <aside className="lg:col-span-4">
              <div className="sticky top-28 border border-ink/15 bg-sand/25 p-6 sm:p-7 space-y-6">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                  Order Summary
                </h2>

                <div className="space-y-3 border-b border-ink/12 pb-5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-charcoal">Items ({itemCount})</span>
                    <span className="font-mono font-medium tabular-nums text-ink">
                      {formatNGN(subtotalNgn)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-charcoal">Shipping</span>
                    <span className="font-mono text-xs text-charcoal">
                      Calculated at checkout
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-[0.14em] font-medium text-ink">
                    Estimated Subtotal
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-ink">
                    {formatNGN(subtotalNgn)}
                  </span>
                </div>

                <div className="space-y-3 pt-1">
                  <Link href="/checkout" className="block">
                    <Button variant="primary" size="lg" fullWidth>
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/shop" className="block">
                    <Button variant="outline" size="md" fullWidth>
                      Continue Shopping
                    </Button>
                  </Link>
                </div>

                <p className="font-mono text-[11px] leading-relaxed text-charcoal">
                  NGN pricing · Secured checkout via Paystack card &amp; bank transfer.
                </p>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </section>
  );
}
