import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "Returns & Refunds Policy",
};

export default function ReturnsPolicyPage() {
  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-3xl space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
            Policies
          </p>
          <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
            Returns &amp; Refunds Policy
          </h1>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-charcoal">
          <p>
            We offer a 14-day return window from the date of delivery for items in
            original, unmarked condition with all cables and packaging included.
          </p>
          <p>
            If any hardware arrives damaged or develops a functional fault under normal
            studio use within 24 months, LANEEN repairs or replaces the unit at no cost.
          </p>
          <p>
            Approved refunds are returned directly to your original NGN payment method
            within 3–5 business days after studio inspection.
          </p>
        </div>
      </Container>
    </section>
  );
}

