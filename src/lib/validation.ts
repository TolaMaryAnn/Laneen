import { z } from "zod";
import { NIGERIAN_STATES } from "@/lib/shipping";

export const createOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Enter a valid email address").toLowerCase(),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s\-()]/g, ""))
      .refine((val) => /^\+?\d{10,15}$/.test(val), "Enter a valid phone number"),
  }),
  shipping: z.object({
    addressLine: z.string().trim().min(6, "Enter a complete delivery address").max(250),
    city: z.string().trim().min(2, "Enter your city or LGA").max(80),
    state: z.enum(NIGERIAN_STATES),
    deliveryInstructions: z.string().trim().max(300).optional().default(""),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Order must contain at least one item"),
  paymentProvider: z.enum(["PAYSTACK", "FLUTTERWAVE", "CRYPTO", "NAIRA_SMART_CONTRACT"]).default("PAYSTACK"),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4, "Order reference is required").toUpperCase(),
  email: z.string().trim().email("Checkout email is required").toLowerCase(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
});

export const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  name: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(2000),
  basePriceNgn: z.number().int().min(100),
  categorySlug: z.string().trim().min(1),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(true),
  shippingNote: z
    .string()
    .trim()
    .optional()
    .default("Ships within 24 hours from Lagos."),
  specifications: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        value: z.string().trim().min(1),
      })
    )
    .default([]),
  variants: z
    .array(
      z.object({
        sku: z.string().trim().min(3).max(60),
        colorName: z.string().trim().min(2).max(60),
        colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid hex color"),
        priceNgn: z.number().int().min(100),
        stock: z.number().int().min(0),
        images: z.array(z.string().trim().min(1)).min(1),
      })
    )
    .min(1),
});

