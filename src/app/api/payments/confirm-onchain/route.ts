import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndSettlePayment } from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

const confirmSchema = z.object({
  reference: z.string().trim().min(4),
  txHash: z.string().trim().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid EVM transaction hash."),
  walletAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid on-chain confirmation payload.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await verifyAndSettlePayment(parsed.data.reference, {
      txHash: parsed.data.txHash,
      walletAddress: parsed.data.walletAddress,
    });

    return NextResponse.json({
      verified: result.payment.status === "SUCCEEDED",
      status: result.payment.status,
      idempotent: result.idempotent,
      payment: {
        reference: result.payment.reference,
        provider: result.payment.provider,
        status: result.payment.status,
        currency: result.payment.currency,
        amountNgn: result.payment.amountNgn,
        onChainTxHash: result.payment.onChainTxHash,
        blockchainNetwork: result.payment.blockchainNetwork,
      },
      order: {
        orderNumber: result.order.orderNumber,
        status: result.order.status,
        paymentStatus: result.order.paymentStatus,
        totalNgn: result.order.totalNgn,
      },
      failureReason: result.failureReason,
    });
  } catch (error) {
    if (error instanceof PaymentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to verify on-chain transaction." },
      { status: 500 }
    );
  }
}

