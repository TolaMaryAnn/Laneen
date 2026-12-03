import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  adminDeleteProduct,
  adminUpdateProduct,
  handleAdminApiError,
} from "@/lib/admin-service";

const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  subtitle: z.string().trim().min(2).max(160).optional(),
  shortDescription: z.string().trim().min(10).max(300).optional(),
  description: z.string().trim().min(20).max(2000).optional(),
  basePriceNgn: z.number().int().min(100).optional(),
  categorySlug: z.string().trim().min(1).optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  shippingNote: z.string().trim().min(2).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product update payload", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await adminUpdateProduct(id, parsed.data);
    return NextResponse.json({ product: updated });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const res = await adminDeleteProduct(id);
    return NextResponse.json(res);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
