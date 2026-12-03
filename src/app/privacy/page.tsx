import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-3xl space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
            Legal
          </p>
          <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
            Privacy Policy
          </h1>
        </div>
        <div className="space-y-5 text-sm leading-relaxed text-charcoal">
          <p>
            LANEEN collects only the information necessary to process, dispatch, and
            verify your orders—including your name, email address, phone number, and
            delivery location.
          </p>
          <p>
            Card details and sensitive banking credentials are never stored on LANEEN
            servers. All traditional NGN checkout transactions are handled over
            encrypted channels by our payment provider, Paystack.
          </p>
        </div>
      </Container>
    </section>
  );
}

