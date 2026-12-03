"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-ink text-ivory border-b border-ink">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-2 text-center sm:gap-4 sm:px-8 sm:py-2.5 lg:px-12">
        <span className="hidden w-6 sm:block" aria-hidden="true" />
        <p className="flex-1 font-mono text-[10px] leading-snug uppercase tracking-[0.11em] sm:text-[11px] sm:tracking-[0.14em] text-ivory/90">
          Complimentary Lagos courier over ₦200,000 ·{" "}
          <Link
            href="/shop"
            className="underline decoration-sand/60 underline-offset-4 transition-colors hover:text-sand"
          >
            Explore New Releases
          </Link>
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-ivory/70 transition-colors hover:text-ivory cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

