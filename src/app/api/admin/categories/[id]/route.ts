import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  adminDeleteCategory,
  adminUpdateCategory,
  handleAdminApiError,
} from "@/lib/admin-service";

const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(5).max(300).optional(),
  image: z.string().trim().min(1).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category update." }, { status: 400 });
    }

    const category = await adminUpdateCategory(id, parsed.data);
    return NextResponse.json({ category });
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
    const res = await adminDeleteCategory(id);
    return NextResponse.json(res);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
