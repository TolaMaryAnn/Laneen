import { cn } from "@/lib/format";

interface LaneenLogoProps {
  variant?: "lockup" | "wordmark" | "mark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: {
    mark: "h-5 w-5",
    text: "text-[15px] tracking-[0.26em]",
    gap: "gap-2.5",
  },
  md: {
    mark: "h-6 w-6",
    text: "text-[18px] tracking-[0.28em]",
    gap: "gap-3",
  },
  lg: {
    mark: "h-8 w-8",
    text: "text-[24px] tracking-[0.30em]",
    gap: "gap-3.5",
  },
} as const;

export function LaneenLogo({
  variant = "lockup",
  size = "md",
  className,
}: LaneenLogoProps) {
  const styles = sizeMap[size];

  const markElement = (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn(styles.mark, "shrink-0 text-current")}
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M9.5 7.5V20.5H19.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <rect x="17.5" y="7.5" width="2.5" height="2.5" fill="currentColor" />
    </svg>
  );

  if (variant === "mark") {
    return (
      <span
        className={cn("inline-flex items-center text-ink", className)}
        aria-label="LANEEN"
      >
        {markElement}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center select-none text-ink",
        styles.gap,
        className
      )}
    >
      {variant === "lockup" && markElement}
      <span
        className={cn(
          "font-semibold uppercase leading-none",
          styles.text
        )}
      >
        LANEEN
      </span>
    </span>
  );
}

