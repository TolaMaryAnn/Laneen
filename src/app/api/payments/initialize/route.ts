import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAppBaseUrl,
  initializeOrderPayment,
} from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

const initSchema = z.object({
  orderId: z.string().trim().min(1),
  provider: z
    .enum(["PAYSTACK", "FLUTTERWAVE", "CRYPTO", "NAIRA_SMART_CONTRACT"])
    .optional(),
  asset: z.enum(["NGN", "USDC", "USDT", "ETH", "CNGN"]).optional(),
  chainId: z.number().int().positive().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = initSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment initialization payload." },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const payment = await initializeOrderPayment({
      orderId: parsed.data.orderId,
      provider: parsed.data.provider,
      asset: parsed.data.asset,
      chainId: parsed.data.chainId,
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
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to initialize payment." },
      { status: 500 }
    );
  }
}
