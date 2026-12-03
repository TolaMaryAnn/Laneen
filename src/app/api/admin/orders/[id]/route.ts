import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { adminUpdateOrder, handleAdminApiError } from "@/lib/admin-service";

const updateOrderSchema = z.object({
  status: z
    .enum([
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ])
    .optional(),
  trackingCode: z.string().trim().max(120).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order status update payload." },
        { status: 400 }
      );
    }

    const updated = await adminUpdateOrder(id, parsed.data);
    return NextResponse.json({ order: updated });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
