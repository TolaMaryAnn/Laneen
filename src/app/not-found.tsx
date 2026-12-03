import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFoundPage() {
  return (
    <section className="py-24 lg:py-32">
      <Container className="max-w-xl text-center space-y-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-taupe">
          404 · Not Found
        </p>
        <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
          This object or page could not be found.
        </h1>
        <p className="text-sm leading-relaxed text-charcoal">
          The item may have moved or the URL may be incomplete. Return to the main
          catalogue to browse available hardware.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/shop">
            <Button variant="primary" size="md">
              Browse Shop
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="md">
              Return Home
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
}

