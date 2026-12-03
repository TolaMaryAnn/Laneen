import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminSummaryData, handleAdminApiError } from "@/lib/admin-service";

export async function GET() {
  try {
    await requireAdminSession();
    const summary = await getAdminSummaryData();
    return NextResponse.json({ summary });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
