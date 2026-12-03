import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import {
  ClearCartOnConfirmed,
  RetryPaymentButton,
} from "@/components/checkout/OrderConfirmationActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { formatNGN } from "@/lib/format";
import { verifyAndSettlePayment } from "@/lib/payments/payment-service";
import { PaymentError } from "@/lib/payments/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Order Confirmation",
  description: "Server-verified order and payment confirmation status.",
};

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{
    reference?: string;
    trxref?: string;
    tx_ref?: string;
    transaction_id?: string;
    txHash?: string;
  }>;
}) {
  const params = await searchParams;
  const reference = (
    params.reference ||
    params.trxref ||
    params.tx_ref
  )?.trim();

  if (!reference) {
    return (
      <section className="py-16 sm:py-20 lg:py-24">
        <Container className="max-w-2xl">
          <div className="border border-ink/15 bg-sand/20 p-6 sm:p-12 space-y-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-taupe" />
              <Badge tone="outline">No Reference Provided</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium text-ink">
              Order reference required
            </h1>
            <p className="text-sm leading-relaxed text-charcoal">
              Confirmations are issued exclusively from server-verified transaction
              references (Paystack, Flutterwave, or on-chain Escrow receipts).
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/track-order">
                <Button variant="primary" size="md">
                  Track Existing Order
                </Button>
              </Link>
              <Link href="/shop">
                <Button variant="outline" size="md">
                  Return to Shop
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  let verificationError: string | null = null;
  let result: Awaited<ReturnType<typeof verifyAndSettlePayment>> | null = null;

  try {
    result = await verifyAndSettlePayment(reference, {
      providerTransactionId: params.transaction_id?.trim(),
      txHash: params.txHash?.trim(),
    });
  } catch (err) {
    verificationError =
      err instanceof PaymentError
        ? err.message
        : "Unable to verify this payment transaction on the server.";
  }

  if (verificationError || !result) {
    return (
      <section className="py-16 sm:py-20 lg:py-24">
        <Container className="max-w-2xl">
          <div className="border border-ink/15 bg-sand/20 p-6 sm:p-12 space-y-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-ink" />
              <Badge tone="neutral">Verification Unavailable</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium text-ink">
              Could not confirm payment
            </h1>
            <p className="font-mono text-xs text-taupe break-all">
              Reference: {reference}
            </p>
            <p className="text-sm leading-relaxed text-charcoal">
              {verificationError}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/checkout">
                <Button variant="primary" size="md">
                  Return to Checkout
                </Button>
              </Link>
              <Link href="/track-order">
                <Button variant="outline" size="md">
                  Track Order
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const { payment, order, failureReason } = result;
  const isSucceeded = payment.status === "SUCCEEDED";
  const isProcessing =
    payment.status === "PROCESSING" || payment.status === "PENDING";

  const metaWeb3 =
    payment.metadata &&
      typeof payment.metadata === "object" &&
      "web3" in payment.metadata &&
      payment.metadata.web3 &&
      typeof payment.metadata.web3 === "object"
      ? (payment.metadata.web3 as {
        explorerUrl?: string;
        amountDisplay?: string;
        asset?: string;
      })
      : null;

  const explorerTxUrl =
    payment.onChainTxHash && metaWeb3?.explorerUrl
      ? `${metaWeb3.explorerUrl}/tx/${payment.onChainTxHash}`
      : null;

  return (
    <section className="py-14 sm:py-20 lg:py-24">
      <ClearCartOnConfirmed shouldClear={isSucceeded} />
      <Container className="max-w-3xl">
        <div className="border border-ink/15 bg-sand/20 p-6 sm:p-12 space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {isSucceeded ? (
                <CheckCircle2 className="h-5 w-5 text-charcoal" />
              ) : isProcessing ? (
                <Clock className="h-5 w-5 text-taupe" />
              ) : (
                <AlertCircle className="h-5 w-5 text-ink" />
              )}
              <Badge
                tone={
                  isSucceeded ? "charcoal" : isProcessing ? "sand" : "neutral"
                }
              >
                {isSucceeded
                  ? "Payment Verified"
                  : isProcessing
                    ? "Verification Pending"
                    : "Payment Not Completed"}
              </Badge>
              <span className="font-mono text-xs text-taupe">
                Order {order.orderNumber}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-medium tracking-[-0.02em] text-ink">
              {isSucceeded
                ? `Thank you, ${order.customer.fullName.split(" ")[0]}. Your order is confirmed.`
                : isProcessing
                  ? "Waiting on final settlement confirmation"
                  : "Payment could not be completed"}
            </h1>

            <p className="text-sm leading-relaxed text-charcoal">
              {isSucceeded
                ? `Verified via ${payment.provider}${payment.channel ? ` (${payment.channel})` : ""}. We are preparing your LANEEN hardware for dispatch from Lagos.`
                : isProcessing
                  ? "Your bank, card, or blockchain transaction is still settling. Refresh shortly or check status using your order reference."
                  : failureReason ||
                  "No settlement was confirmed for this transaction reference. You can retry payment safely below."}
            </p>
          </div>

          {/* Transaction & Order Metadata */}
          <div className="grid grid-cols-1 gap-4 border-y border-ink/12 py-5 text-xs sm:grid-cols-3">
            <div>
              <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                Payment Ref
              </p>
              <p className="mt-1 font-mono text-ink break-all">
                {payment.reference}
              </p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                Order Status
              </p>
              <p className="mt-1 font-mono text-ink">
                {order.status.replace(/_/g, " ")}
              </p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                Total Amount
              </p>
              <p className="mt-1 font-mono font-semibold text-ink tabular-nums">
                {formatNGN(order.totalNgn)}
              </p>
            </div>
          </div>

          {/* On-Chain Smart Contract Receipt */}
          {payment.onChainTxHash && (
            <div className="border border-ink/15 bg-ivory p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] text-taupe">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Smart Contract Proof</span>
                </span>
                {payment.blockchainNetwork && (
                  <Badge tone="outline">{payment.blockchainNetwork}</Badge>
                )}
              </div>
              <p className="font-mono text-ink break-all">
                Tx: {payment.onChainTxHash}
              </p>
              {payment.smartContractRef && (
                <p className="font-mono text-charcoal break-all">
                  Escrow Contract: {payment.smartContractRef}
                </p>
              )}
              {explorerTxUrl && (
                <a
                  href={explorerTxUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink underline underline-offset-4 hover:text-taupe"
                >
                  <span>View on Block Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {/* Items Breakdown */}
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
              Order Items
            </p>
            <ul className="divide-y divide-ink/10 border border-ink/12 bg-ivory px-4">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between py-3.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-ink">{item.productName}</p>
                    <p className="text-xs text-charcoal">
                      {item.colorName} · SKU {item.sku} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-ink">
                    {formatNGN(item.lineTotalNgn)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Delivery Destination */}
          {order.shippingInfo && (
            <div className="border border-ink/12 bg-ivory p-4 text-xs text-charcoal space-y-1">
              <p className="font-mono uppercase tracking-[0.12em] text-taupe">
                Delivery Destination
              </p>
              <p className="font-medium text-ink">
                {order.shippingInfo.recipientName} · {order.shippingInfo.phone}
              </p>
              <p>
                {order.shippingInfo.addressLine}, {order.shippingInfo.city},{" "}
                {order.shippingInfo.state}
              </p>
              <p className="text-taupe">
                {order.shippingInfo.zoneLabel} · ETA{" "}
                {order.shippingInfo.estimatedDelivery}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!isSucceeded && (
              <RetryPaymentButton
                orderNumber={order.orderNumber}
                provider={payment.provider}
              />
            )}
            <Link href="/track-order">
              <Button variant={isSucceeded ? "primary" : "outline"} size="md">
                Track Order
              </Button>
            </Link>
            <Link href="/shop">
              <Button variant="outline" size="md">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
