"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "subscribed" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Unable to subscribe right now.");
        return;
      }
      setStatus("subscribed");
      setMessage(
        data.message ??
          "You're on the list for studio dispatches and limited hardware drops."
      );
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error while subscribing. Please try again.");
    }
  };

  return (
    <section className="border-b border-ink/12 bg-ivory py-20 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-10 border border-ink/15 bg-sand/25 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Studio Dispatches
            </p>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
              Quiet notes on new releases &amp; small-batch restocks.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-charcoal">
              No weekly noise. We write only when a new object leaves the workshop
              or a limited bronze finish returns to inventory.
            </p>
          </div>

          <div className="lg:col-span-6">
            {status === "subscribed" ? (
              <div className="flex items-start gap-3 border border-taupe/40 bg-ivory p-5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-ink">Subscribed</p>
                  <p className="text-xs text-charcoal">{message}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === "error") setStatus("idle");
                    }}
                    placeholder="you@studio.com"
                    className="h-12 flex-1 border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink placeholder:text-charcoal/50 focus:border-ink focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={status === "loading"}
                  >
                    {status === "loading" ? "Saving..." : "Subscribe"}
                  </Button>
                </div>
                {status === "error" && (
                  <p className="text-xs text-ink font-medium">{message}</p>
                )}
              </form>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
