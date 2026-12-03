import { NextRequest, NextResponse } from "next/server";
import { processFlutterwaveWebhook } from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const result = await processFlutterwaveWebhook(request.headers, rawBody);
    return NextResponse.json({ received: true, ...result }, { status: 200 });
  } catch (error) {
    if (error instanceof PaymentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Flutterwave webhook processing failed." },
      { status: 500 }
    );
  }
}

