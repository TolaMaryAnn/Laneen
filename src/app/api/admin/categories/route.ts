import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  adminCreateCategory,
  adminListCategories,
  handleAdminApiError,
} from "@/lib/admin-service";

const categorySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(300),
  image: z.string().trim().min(1),
});

export async function GET() {
  try {
    await requireAdminSession();
    const categories = await adminListCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category payload", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const category = await adminCreateCategory(parsed.data);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
