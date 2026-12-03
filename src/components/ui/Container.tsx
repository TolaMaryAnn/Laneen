import type { ReactNode } from "react";
import { cn } from "@/lib/format";

interface ContainerProps {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "main" | "header" | "footer";
}

export function Container({
  children,
  className,
  as: Component = "div",
}: ContainerProps) {
  return (
    <Component
      className={cn(
        "mx-auto w-full max-w-[1360px] px-5 sm:px-8 lg:px-12",
        className
      )}
    >
      {children}
    </Component>
  );
}

