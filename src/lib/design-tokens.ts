export const LANEEN_COLORS = {
  ivory: "#F5F2EC",
  sand: "#D8C9B5",
  taupe: "#8B7764",
  ink: "#20201E",
  charcoal: "#343B36",
} as const;

export const LANEEN_PALETTE_TOKENS = [
  {
    name: "Warm Ivory",
    token: "--bg-primary",
    hex: "#F5F2EC",
    role: "Primary canvas & editorial breathing room",
  },
  {
    name: "Sand",
    token: "--bg-secondary",
    hex: "#D8C9B5",
    role: "Secondary surfaces, product pedestals & subtle dividers",
  },
  {
    name: "Muted Taupe",
    token: "--accent",
    hex: "#8B7764",
    role: "Restrained accents, active borders & micro-labels",
  },
  {
    name: "Soft Black",
    token: "--text-primary",
    hex: "#20201E",
    role: "Primary typography, headlines & primary actions",
  },
  {
    name: "Forest Charcoal",
    token: "--text-secondary",
    hex: "#343B36",
    role: "Secondary body copy, specifications & muted metadata",
  },
] as const;

export const LANEEN_BRAND = {
  name: "LANEEN",
  tagline: "Considered objects for everyday focus.",
  established: "Lagos · Designed for permanence",
  currency: "NGN",
} as const;

