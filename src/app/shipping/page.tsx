import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "Shipping & Delivery Policy",
};

export default function ShippingPolicyPage() {
  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-3xl space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
            Policies
          </p>
          <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
            Shipping &amp; Delivery Policy
          </h1>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-charcoal">
          <p>
            Orders placed before 2:00 PM WAT on business days are inspected and
            handed to our courier partner the same day from Lagos.
          </p>
          <div className="border border-ink/12 divide-y divide-ink/12">
            <div className="flex justify-between p-4">
              <span className="font-medium text-ink">Lagos Delivery</span>
              <span className="font-mono text-xs text-taupe">1 Business Day · ₦3,500 (Free over ₦200,000)</span>
            </div>
            <div className="flex justify-between p-4">
              <span className="font-medium text-ink">Abuja &amp; South-West</span>
              <span className="font-mono text-xs text-taupe">2–3 Business Days · ₦6,500</span>
            </div>
            <div className="flex justify-between p-4">
              <span className="font-medium text-ink">Nationwide Express</span>
              <span className="font-mono text-xs text-taupe">3–5 Business Days · ₦8,000</span>
            </div>
          </div>
          <p>
            Every shipment includes a unique LANEEN order reference allowing real-time
            verification on our Order Tracking page.
          </p>
        </div>
      </Container>
    </section>
  );
}

