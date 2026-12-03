import { NextResponse } from "next/server";
import { fetchAllCategories } from "@/lib/store-service";

export async function GET() {
  const categories = await fetchAllCategories();
  return NextResponse.json({ categories });
}

