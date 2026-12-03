import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { adminListCustomers, handleAdminApiError } from "@/lib/admin-service";

export async function GET() {
  try {
    await requireAdminSession();
    const customers = await adminListCustomers();
    return NextResponse.json({ customers });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
