import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { adminUpdateCustomer, handleAdminApiError } from "@/lib/admin-service";

const updateCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid customer update payload." },
        { status: 400 }
      );
    }

    const customer = await adminUpdateCustomer(id, parsed.data);
    return NextResponse.json({ customer });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
