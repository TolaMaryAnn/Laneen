import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { adminUpdateInventory, handleAdminApiError } from "@/lib/admin-service";

const inventoryUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(100000),
  lowStockThreshold: z.number().int().min(0).max(1000).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ variantId: string }> }
) {
  try {
    await requireAdminSession();
    const { variantId } = await context.params;
    const body = await request.json();
    const parsed = inventoryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid inventory update payload." },
        { status: 400 }
      );
    }

    const updated = await adminUpdateInventory(
      variantId,
      parsed.data.quantity,
      parsed.data.lowStockThreshold
    );

    return NextResponse.json({ inventory: updated });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
