import { NextRequest, NextResponse } from "next/server";
import { StoreServiceError, trackOrderLookup } from "@/lib/store-service";
import { trackOrderSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = trackOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid tracking request",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const tracking = await trackOrderLookup(
      parsed.data.orderNumber,
      parsed.data.email
    );
    return NextResponse.json({ order: tracking });
  } catch (error) {
    if (error instanceof StoreServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to look up order" },
      { status: 500 }
    );
  }
}

