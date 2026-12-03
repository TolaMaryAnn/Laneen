import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  adminCreateProduct,
  adminListProducts,
  handleAdminApiError,
} from "@/lib/admin-service";
import { createProductSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminSession();
    const products = await adminListProducts();
    return NextResponse.json({ products });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await adminCreateProduct(parsed.data);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
