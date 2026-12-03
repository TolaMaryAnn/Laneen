import type { ReactNode } from "react";
import { cn } from "@/lib/format";

type BadgeTone = "neutral" | "sand" | "taupe" | "charcoal" | "outline";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-ink text-ivory border-ink",
  sand: "bg-sand text-ink border-sand",
  taupe: "bg-taupe text-ivory border-taupe",
  charcoal: "bg-charcoal text-ivory border-charcoal",
  outline: "bg-transparent text-charcoal border-ink/20",
};

export function Badge({
  tone = "outline",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] leading-none",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

