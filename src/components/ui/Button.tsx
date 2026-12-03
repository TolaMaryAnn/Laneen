import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-ivory border border-ink hover:bg-charcoal hover:border-charcoal active:bg-ink",
  secondary:
    "bg-sand text-ink border border-sand hover:bg-taupe hover:text-ivory hover:border-taupe",
  outline:
    "bg-transparent text-ink border border-ink/25 hover:border-ink hover:bg-sand/30",
  ghost:
    "bg-transparent text-ink border border-transparent hover:text-taupe",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs tracking-[0.12em]",
  md: "h-11 px-6 text-[13px] tracking-[0.12em]",
  lg: "h-12 px-8 text-[13px] tracking-[0.14em]",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[2px] font-medium uppercase transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

