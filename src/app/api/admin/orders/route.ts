import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { adminListOrders, handleAdminApiError } from "@/lib/admin-service";

export async function GET() {
  try {
    await requireAdminSession();
    const orders = await adminListOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
