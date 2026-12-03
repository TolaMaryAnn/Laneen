import Link from "next/link";
import { LaneenLogo } from "@/components/brand/LaneenLogo";
import { Container } from "@/components/ui/Container";
import { LANEEN_CATEGORIES } from "@/data/catalog";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/12 bg-sand/30 text-ink">
      <Container className="py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-5">
            <LaneenLogo variant="lockup" size="md" />
            <p className="max-w-sm text-sm leading-relaxed text-charcoal">
              LANEEN designs calm, tactile desktop tools and everyday hardware
              built from machined aluminium, brass, and natural cork. Crafted for
              long-term focus rather than seasonal cycles.
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
              Lagos · Nationwide NGN Dispatch
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div className="space-y-4">
              <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Shop
              </h3>
              <ul className="space-y-2.5 text-sm text-charcoal">
                <li>
                  <Link href="/shop" className="hover:text-ink transition-colors">
                    All Products
                  </Link>
                </li>
                {LANEEN_CATEGORIES.map((category) => (
                  <li key={category.slug}>
                    <Link
                      href={`/shop?category=${category.slug}`}
                      className="hover:text-ink transition-colors"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Company
              </h3>
              <ul className="space-y-2.5 text-sm text-charcoal">
                <li>
                  <Link href="/about" className="hover:text-ink transition-colors">
                    About LANEEN
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-ink transition-colors">
                    Contact Studio
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-ink transition-colors">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/track-order"
                    className="hover:text-ink transition-colors"
                  >
                    Order Tracking
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-4 col-span-2 sm:col-span-1">
              <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-taupe">
                Policies
              </h3>
              <ul className="space-y-2.5 text-sm text-charcoal">
                <li>
                  <Link href="/shipping" className="hover:text-ink transition-colors">
                    Shipping &amp; Delivery
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="hover:text-ink transition-colors">
                    Returns &amp; Refunds
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-ink transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-ink transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-ink/12 pt-8 text-xs text-charcoal sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LANEEN Objects. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
            <span>NGN (₦) Storefront</span>
            <span className="text-taupe">·</span>
            <span>Paystack · Flutterwave · Smart Contract Escrow</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}

