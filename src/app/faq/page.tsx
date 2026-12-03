import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "Frequently Asked Questions",
  description: "Common questions on LANEEN products, shipping across Nigeria, and payments.",
};

const FAQS = [
  {
    q: "Where do LANEEN orders ship from?",
    a: "All verified orders are packed and dispatched from our studio in Victoria Island, Lagos. Lagos Island and Mainland deliveries typically arrive within 24 hours; interstate deliveries take 2–4 business days.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept Nigerian Naira (NGN) payments via debit/credit cards and bank transfers processed securely through Paystack. Support for regulated digital asset settlements is also part of our upcoming roadmap.",
  },
  {
    q: "Are the cables and adapters included with docks and lamps?",
    a: "Yes. Monolith Dock 01 includes a 1.8m braided linen USB-C cable, and Arc Lamp S2 ships with a universal 100–240V USB-C PD power adapter suitable for Nigerian sockets.",
  },
  {
    q: "What is your warranty and return window?",
    a: "Unused hardware in original packaging can be returned within 14 days of delivery. All LANEEN lighting and charging hardware carries a 24-month manufacturing warranty.",
  },
];

export default function FaqPage() {
  return (
    <section className="py-20 lg:py-24">
      <Container className="max-w-4xl">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
          FAQ
        </p>
        <h1 className="mt-2 text-4xl font-medium tracking-[-0.02em] text-ink">
          Frequently asked questions
        </h1>

        <div className="mt-12 divide-y divide-ink/12 border-y border-ink/12">
          {FAQS.map((item) => (
            <div key={item.q} className="py-7 space-y-2.5">
              <h2 className="text-lg font-medium text-ink">{item.q}</h2>
              <p className="text-sm leading-relaxed text-charcoal">{item.a}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

