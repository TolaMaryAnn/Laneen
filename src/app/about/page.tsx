import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export const metadata = {
  title: "About LANEEN",
  description:
    "The design philosophy, materials, and studio principles behind LANEEN hardware.",
};

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-ink/12 bg-ivory py-20 lg:py-28">
        <Container>
          <div className="max-w-3xl space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-taupe">
              About LANEEN
            </p>
            <h1 className="text-4xl font-medium tracking-[-0.025em] text-ink sm:text-5xl">
              Hardware shaped for calm workspaces and decades of daily touch.
            </h1>
            <p className="text-base leading-relaxed text-charcoal sm:text-lg">
              LANEEN was founded on a simple irritation with disposable desk plastic:
              lightweight stands that slide across your table, glare-heavy lamps, and
              tangled cables competing for attention. We build fewer objects—weighted,
              silent, and honest in proportion.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-b border-ink/12 bg-sand/25 py-16 lg:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="relative aspect-[16/10] overflow-hidden border border-ink/15 bg-ivory">
                <Image
                  src="/images/hero/laneen-hero.jpg"
                  alt="LANEEN studio objects on travertine surface"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-5 space-y-6">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Material Honesty
              </p>
              <h2 className="text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
                Bead-blasted aluminium, solid brass, and natural cork.
              </h2>
              <p className="text-sm leading-relaxed text-charcoal">
                Every LANEEN dock, lamp, and stand is machined from recyclable 6061
                aluminium or powder-coated steel, paired with internal brass ballast
                for unmistakable weight. Surfaces age cleanly without peeling rubber
                coatings.
              </p>
              <Link href="/shop">
                <Button variant="primary" size="md">
                  <span>Explore the Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16 lg:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border border-ink/12 p-7 space-y-3">
              <span className="font-mono text-xs text-taupe">01</span>
              <h3 className="text-lg font-medium text-ink">Deliberate Weight</h3>
              <p className="text-sm leading-relaxed text-charcoal">
                Docks and pedestals carry internal cores so cords release with one
                hand instead of dragging across your desk.
              </p>
            </div>
            <div className="border border-ink/12 p-7 space-y-3">
              <span className="font-mono text-xs text-taupe">02</span>
              <h3 className="text-lg font-medium text-ink">Lagos Fulfillment</h3>
              <p className="text-sm leading-relaxed text-charcoal">
                All NGN orders are inspected, serialized, and dispatched directly from
                our Lagos studio with reliable nationwide couriers.
              </p>
            </div>
            <div className="border border-ink/12 p-7 space-y-3">
              <span className="font-mono text-xs text-taupe">03</span>
              <h3 className="text-lg font-medium text-ink">Serviceable Design</h3>
              <p className="text-sm leading-relaxed text-charcoal">
                Standard USB-C cabling and replaceable mechanical joints keep your
                objects relevant across device generations.
              </p>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

