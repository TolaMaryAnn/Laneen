"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Order Support");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill out your name, email, and message.");
      return;
    }
    setError("");
    setSubmitted(true);
  };

  return (
    <section className="py-20 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Contact Studio
            </p>
            <h1 className="text-4xl font-medium tracking-[-0.02em] text-ink">
              We respond within one business day.
            </h1>
            <p className="text-sm leading-relaxed text-charcoal">
              Questions on product specifications, Lagos same-day delivery, corporate
              studio outfitting, or order updates? Reach our studio team directly.
            </p>

            <div className="space-y-4 border-t border-ink/12 pt-6 text-sm text-charcoal">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                  Studio Email
                </p>
                <p className="mt-1 text-ink">concierge@laneen.store</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                  Dispatch Studio
                </p>
                <p className="mt-1 text-ink">Victoria Island, Lagos · Nigeria</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                  Hours
                </p>
                <p className="mt-1 text-ink">Monday – Friday, 9:00 – 17:30 WAT</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-ink/15 bg-sand/20 p-6 sm:p-10">
              {submitted ? (
                <div className="space-y-4 py-8">
                  <div className="inline-flex h-10 w-10 items-center justify-center border border-taupe bg-ivory text-taupe">
                    <Check className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl font-medium text-ink">
                    Message received
                  </h2>
                  <p className="text-sm leading-relaxed text-charcoal">
                    Thank you, {name}. Our studio concierge will follow up at{" "}
                    <span className="font-medium text-ink">{email}</span> regarding{" "}
                    {topic}.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                  >
                    Send Another Note
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-name"
                        className="block font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Adaeze Okafor"
                        className="h-11 w-full border border-ink/20 bg-ivory px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-email"
                        className="block font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="adaeze@domain.com"
                        className="h-11 w-full border border-ink/20 bg-ivory px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="contact-topic"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal"
                    >
                      Subject
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="h-11 w-full border border-ink/20 bg-ivory px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                    >
                      <option>Order Support</option>
                      <option>Product Specifications</option>
                      <option>Studio / Bulk Orders</option>
                      <option>Returns &amp; Warranty</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-charcoal"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your order reference or product question..."
                      className="w-full border border-ink/20 bg-ivory p-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                    />
                  </div>

                  {error && <p className="text-xs font-medium text-ink">{error}</p>}

                  <Button type="submit" variant="primary" size="lg">
                    Send Message
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

