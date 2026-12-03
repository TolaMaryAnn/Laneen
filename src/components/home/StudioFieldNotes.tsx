"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui/Container";

const FIELD_NOTES = [
  {
    id: "fn-01",
    code: "NOTE 01",
    title: "Why 640 grams is the threshold for single-handed undocking",
    summary:
      "Most desktop phone stands fail at the same daily gesture: unplugging with one hand while reaching for a coffee or notebook.",
    body: "When a lightweight plastic dock sits under 250g, adhesive gel pads either peel wooden lacquer or surrender after two months of dust buildup. Monolith Dock 01 conceals a CNC-turned internal C360 brass ballast directly under a 65-degree cradle geometry. Combined with micro-suction natural elastomer feet, downward shear holds firm while vertical lift releases effortlessly.",
  },
  {
    id: "fn-02",
    code: "NOTE 02",
    title: "CRI 97+ illumination tuned against natural stone and cork",
    summary:
      "Generic desktop LEDs spike in blue-cyan phosphor bands, washing warm interiors into flat hospital light.",
    body: "Arc Lamp S2 uses custom multi-phosphor architectural LEDs calibrated between 2700K candlelight warmth and 4000K drafting neutrality at Color Rendering Index 97+. Skin tones, timber grain, paper sketches, and espresso ceramic read accurately late into evening work sessions without flicker.",
  },
  {
    id: "fn-03",
    code: "NOTE 03",
    title: "Dual-rail settlement: Regulated NGN Gateways + On-Chain Escrow",
    summary:
      "Customers in Nigeria and abroad can pay using Verve/Visa/Mastercard, Bank Transfer, cNGN, USDC, or ETH.",
    body: "Checkout validates stock atomically first, then quotes authoritative NGN totals to Paystack or Flutterwave OR deterministic token amounts to LaneenCheckoutEscrow (Solidity 0.8.24). Orders transition to CONFIRMED strictly after independent API verification or on-chain OrderPaid log inspection.",
  },
];

export function StudioFieldNotes() {
  const [openId, setOpenId] = useState<string>("fn-01");

  return (
    <section className="border-b border-ink/12 bg-sand/20 py-16 sm:py-20">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Studio Journal
            </p>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
              Engineering notes from Lagos
            </h2>
            <p className="text-sm leading-relaxed text-charcoal">
              Brief technical essays documenting why LANEEN hardware feels quiet in
              everyday use.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-ink/12 border-y border-ink/12">
            {FIELD_NOTES.map((note) => {
              const isOpen = openId === note.id;
              return (
                <div key={note.id} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? "" : note.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                        {note.code}
                      </span>
                      <h3 className="text-lg font-medium text-ink">
                        {note.title}
                      </h3>
                    </div>
                    <ChevronDown
                      className={`mt-2 h-4 w-4 shrink-0 text-ink transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-charcoal pr-6">
                      <p className="font-medium text-ink">{note.summary}</p>
                      <p>{note.body}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}

