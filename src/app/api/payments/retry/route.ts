import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAppBaseUrl,
  retryOrderPayment,
} from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

const retrySchema = z.object({
  orderNumber: z.string().trim().min(4),
  email: z.string().trim().email().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = retrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid order reference is required to retry payment." },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const payment = await retryOrderPayment({
      orderNumber: parsed.data.orderNumber,
      email: parsed.data.email,
      callbackBaseUrl: getAppBaseUrl(origin),
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (error) {
    if (error instanceof PaymentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to retry payment." },
      { status: 500 }
    );
  }
}

