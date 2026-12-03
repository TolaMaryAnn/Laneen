"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { Button } from "@/components/ui/Button";

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalNgn,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateQuantity,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-ink/15 bg-ivory text-ink shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink/12 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-taupe" />
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em]">
              Bag ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="inline-flex h-9 w-9 items-center justify-center border border-transparent text-charcoal transition-colors hover:border-ink/15 hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center space-y-5 py-12">
              <div className="flex h-14 w-14 items-center justify-center border border-ink/15 bg-sand/30">
                <ShoppingBag className="h-5 w-5 text-taupe" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-medium text-ink">
                  Your bag is currently empty
                </p>
                <p className="max-w-xs text-sm text-charcoal">
                  Explore machined desk hardware, task lighting, and tactile focus objects.
                </p>
              </div>
              <Link href="/shop" onClick={closeDrawer}>
                <Button variant="primary" size="md">
                  Browse Objects
                </Button>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-ink/12">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-5 first:pt-0">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="relative h-24 w-24 shrink-0 overflow-hidden border border-ink/12 bg-sand/25"
                  >
                    <Image
                      src={item.image}
                      alt={`${item.name} in ${item.colorName}`}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeDrawer}
                          className="block truncate text-sm font-medium text-ink hover:text-taupe transition-colors"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-charcoal">
                          <span
                            className="inline-block h-2.5 w-2.5 border border-ink/25"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <span>{item.colorName}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Remove ${item.name} (${item.colorName})`}
                        className="p-1 text-charcoal/65 transition-colors hover:text-ink cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-ink/20">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="inline-flex h-8 w-8 items-center justify-center text-ink hover:bg-sand/35 transition-colors cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="inline-flex h-8 w-8 items-center justify-center text-ink hover:bg-sand/35 disabled:opacity-35 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-medium tabular-nums text-ink">
                        {formatNGN(item.priceNgn * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-ink/12 bg-sand/20 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.14em] text-charcoal">
                Subtotal
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-ink">
                {formatNGN(subtotalNgn)}
              </span>
            </div>
            <p className="text-xs text-charcoal">
              Delivery fees calculated at checkout based on your state.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link href="/cart" onClick={closeDrawer}>
                <Button variant="outline" size="md" fullWidth>
                  View Bag
                </Button>
              </Link>
              <Link href="/checkout" onClick={closeDrawer}>
                <Button variant="primary" size="md" fullWidth>
                  Checkout
                </Button>
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

