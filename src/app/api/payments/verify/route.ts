import { NextRequest, NextResponse } from "next/server";
import { verifyAndSettlePayment } from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const reference =
    (
      searchParams.get("reference") ||
      searchParams.get("trxref") ||
      searchParams.get("tx_ref")
    )?.trim();
  const transactionId = searchParams.get("transaction_id")?.trim();
  const txHash = searchParams.get("txHash")?.trim();

  if (!reference) {
    return NextResponse.json(
      { error: "Transaction reference is required." },
      { status: 400 }
    );
  }

  try {
    const result = await verifyAndSettlePayment(reference, {
      providerTransactionId: transactionId,
      txHash,
    });
    return NextResponse.json({
      verified: result.payment.status === "SUCCEEDED",
      idempotent: result.idempotent,
      payment: {
        reference: result.payment.reference,
        provider: result.payment.provider,
        status: result.payment.status,
        currency: result.payment.currency,
        amountNgn: result.payment.amountNgn,
        channel: result.payment.channel,
        paidAt: result.payment.paidAt,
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
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
