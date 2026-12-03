import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-3xl space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
            Legal
          </p>
          <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
            Terms &amp; Conditions
          </h1>
        </div>
        <div className="space-y-5 text-sm leading-relaxed text-charcoal">
          <p>
            All product pricing on LANEEN is listed in Nigerian Naira (NGN). Orders
            are confirmed strictly upon server-side payment verification.
          </p>
          <p>
            Inventory availability is checked at checkout to prevent overselling. We
            reserve the right to refund and cancel an unfulfilled order if stock is
            exhausted prior to payment settlement.
          </p>
        </div>
      </Container>
    </section>
  );
}

