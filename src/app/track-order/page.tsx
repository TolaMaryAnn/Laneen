"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { formatNGN } from "@/lib/format";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string;
  currency: string;
  subtotalNgn: number;
  shippingFeeNgn: number;
  totalNgn: number;
  createdAt: string;
  items: Array<{
    productName: string;
    colorName: string;
    sku: string;
    quantity: number;
    lineTotalNgn: number;
  }>;
  shipping: {
    city: string;
    state: string;
    zoneLabel: string;
    estimatedDelivery: string;
    trackingCode: string | null;
  } | null;
}

export default function TrackOrderPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter both your order reference and checkout email address.");
      setOrder(null);
      return;
    }

    setError("");
    setLoading(true);
    setOrder(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: reference.trim(),
          email: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order could not be located.");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Unable to check order status right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-2xl space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
            Dispatch Verification
          </p>
          <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
            Track your order
          </h1>
          <p className="text-sm text-charcoal">
            Enter your LANEEN order reference and the email address used at checkout.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          noValidate
          className="space-y-4 border border-ink/15 bg-sand/20 p-6 sm:p-8"
        >
          <div className="space-y-2">
            <label
              htmlFor="track-reference"
              className="block font-mono text-xs uppercase tracking-[0.12em] text-ink"
            >
              Order Reference
            </label>
            <input
              id="track-reference"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="LN-2026-XXXXX"
              className="h-12 w-full border border-ink/25 bg-ivory px-4 font-mono text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="track-email"
              className="block font-mono text-xs uppercase tracking-[0.12em] text-ink"
            >
              Checkout Email
            </label>
            <input
              id="track-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-ink">{error}</p>}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" variant="primary" size="lg" disabled={loading}>
              {loading ? "Checking..." : "Check Order Status"}
            </Button>
            <Link
              href="/contact"
              className="text-xs font-medium uppercase tracking-[0.12em] text-charcoal hover:text-ink"
            >
              Need Help?
            </Link>
          </div>
        </form>

        {order && (
          <div className="border border-ink/15 bg-ivory p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/12 pb-4">
              <div>
                <p className="font-mono text-xs text-taupe">Order Reference</p>
                <p className="font-mono text-lg font-medium text-ink">
                  {order.orderNumber}
                </p>
              </div>
              <div className="flex gap-2">
                <Badge tone="sand">{order.status.replace(/_/g, " ")}</Badge>
                <Badge
                  tone={order.paymentStatus === "SUCCEEDED" ? "charcoal" : "outline"}
                >
                  Payment: {order.paymentStatus}
                </Badge>
              </div>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                Items
              </p>
              <ul className="divide-y divide-ink/10 border-y border-ink/10">
                {order.items.map((item) => (
                  <li
                    key={item.sku}
                    className="flex justify-between py-3 text-sm"
                  >
                    <span>
                      {item.productName} ({item.colorName}) × {item.quantity}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatNGN(item.lineTotalNgn)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {order.shipping && (
              <div className="text-xs text-charcoal space-y-1">
                <p className="font-medium text-ink">
                  Destination: {order.shipping.city}, {order.shipping.state}
                </p>
                <p>
                  {order.shipping.zoneLabel} · ETA: {order.shipping.estimatedDelivery}
                </p>
                {order.shipping.trackingCode && (
                  <p className="font-mono text-taupe">
                    Courier Tracking: {order.shipping.trackingCode}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-between border-t border-ink/12 pt-4 text-sm font-medium">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatNGN(order.totalNgn)}
              </span>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
