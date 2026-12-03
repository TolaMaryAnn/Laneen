import crypto from "crypto";
import {
  PaymentError,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProviderAdapter,
  type VerifiedPaymentResult,
  type VerifyPaymentInput,
  type WebhookEventResult,
} from "@/lib/payments/types";

const FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3";

interface FlutterwaveInitResponse {
  status: string;
  message: string;
  data?: {
    link: string;
  };
}

interface FlutterwaveVerifyResponse {
  status: string;
  message: string;
  data?: {
    id: number;
    tx_ref: string;
    flw_ref?: string;
    amount: number;
    currency: string;
    status: string;
    payment_type?: string;
    created_at?: string;
    processor_response?: string;
  };
}

/**
 * Live Flutterwave v3 NGN payment adapter (Cards, Bank Transfer, USSD, Mobile Money).
 * Verifies amounts strictly in NGN and validates webhook signatures with `verif-hash`.
 */
export class FlutterwavePaymentProvider implements PaymentProviderAdapter {
  readonly providerId = "FLUTTERWAVE" as const;
  readonly displayName = "Flutterwave (NGN Card, Transfer & USSD)";
  readonly phase = 1 as const;
  readonly supportedCurrencies = ["NGN" as const];

  private getSecretKey(): string {
    const key = process.env.FLUTTERWAVE_SECRET_KEY?.trim() ?? "";
    if (!key) {
      throw new PaymentError(
        "Flutterwave is not configured on the server. Set FLUTTERWAVE_SECRET_KEY in environment variables.",
        503,
        "FLUTTERWAVE_UNCONFIGURED"
      );
    }
    return key;
  }

  isConfigured(): boolean {
    return Boolean(process.env.FLUTTERWAVE_SECRET_KEY?.trim());
  }

  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    if (input.currency !== "NGN") {
      throw new PaymentError(
        "Flutterwave adapter settles NGN transactions.",
        400,
        "UNSUPPORTED_CURRENCY"
      );
    }

    const secretKey = this.getSecretKey();
    const response = await fetch(`${FLUTTERWAVE_BASE_URL}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: input.reference,
        amount: input.amountNgn,
        currency: "NGN",
        redirect_url: input.callbackUrl,
        payment_options: "card,banktransfer,ussd,account",
        customer: {
          email: input.customerEmail,
          name: input.customerName,
        },
        customizations: {
          title: "LANEEN Studio",
          description: `Order ${input.orderNumber}`,
        },
        meta: {
          orderId: input.orderId,
          orderNumber: input.orderNumber,
          ...input.metadata,
        },
      }),
      cache: "no-store",
    });

    const payload = (await response.json()) as FlutterwaveInitResponse;
    if (!response.ok || payload.status !== "success" || !payload.data?.link) {
      throw new PaymentError(
        payload.message || "Flutterwave failed to initialize checkout.",
        502,
        "FLUTTERWAVE_INIT_FAILED"
      );
    }

    return {
      provider: this.providerId,
      reference: input.reference,
      status: "PENDING",
      authorizationUrl: payload.data.link,
      providerReference: input.reference,
      raw: payload.data as unknown as Record<string, unknown>,
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPaymentResult> {
    const secretKey = this.getSecretKey();
    const txId = input.providerTransactionId?.trim();
    const url = txId
      ? `${FLUTTERWAVE_BASE_URL}/transactions/${encodeURIComponent(txId)}/verify`
      : `${FLUTTERWAVE_BASE_URL}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(
          input.reference
        )}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    });

    const payload = (await response.json()) as FlutterwaveVerifyResponse;
    if (!response.ok || payload.status !== "success" || !payload.data) {
      throw new PaymentError(
        payload.message || "Unable to verify transaction with Flutterwave.",
        502,
        "FLUTTERWAVE_VERIFY_FAILED"
      );
    }

    const tx = payload.data;
    const statusLower = (tx.status || "").toLowerCase();
    const refMatches = !tx.tx_ref || tx.tx_ref === input.reference;
    const amountMatches = Math.round(tx.amount) >= Math.round(input.expectedAmountNgn);
    const currencyMatches = tx.currency?.toUpperCase() === "NGN";

    if (statusLower === "successful" && (!refMatches || !amountMatches || !currencyMatches)) {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "FAILED",
        verified: false,
        amountNgn: Math.round(tx.amount),
        settledAmount: String(tx.amount),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.payment_type,
        failureReason: "Verified Flutterwave amount, currency, or reference mismatch.",
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    if (statusLower === "successful") {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "SUCCEEDED",
        verified: true,
        amountNgn: Math.round(tx.amount),
        settledAmount: String(tx.amount),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.payment_type,
        paidAt: tx.created_at ? new Date(tx.created_at) : new Date(),
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    if (statusLower === "pending" || statusLower === "initiated") {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "PROCESSING",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: String(tx.amount ?? 0),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.payment_type,
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    return {
      provider: this.providerId,
      reference: input.reference,
      status: statusLower === "cancelled" ? "CANCELLED" : "FAILED",
      verified: false,
      amountNgn: input.expectedAmountNgn,
      settledAmount: String(tx.amount ?? 0),
      currency: "NGN",
      providerReference: String(tx.id),
      channel: tx.payment_type,
      failureReason: tx.processor_response || `Transaction status: ${tx.status}`,
      raw: tx as unknown as Record<string, unknown>,
    };
  }

  async parseWebhook(
    headers: Headers,
    rawBody: string
  ): Promise<WebhookEventResult> {
    const signature = headers.get("verif-hash")?.trim() ?? "";
    const webhookHash = process.env.FLUTTERWAVE_WEBHOOK_HASH?.trim() ?? "";

    if (!webhookHash || !signature) {
      return { validSignature: false, eventType: "invalid" };
    }

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(webhookHash, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return { validSignature: false, eventType: "invalid_signature" };
    }

    const parsed = JSON.parse(rawBody) as {
      event?: string;
      data?: { tx_ref?: string; status?: string; id?: number };
    };

    const eventType = parsed.event ?? "unknown";
    const reference = parsed.data?.tx_ref;
    const rawStatus = (parsed.data?.status ?? "").toLowerCase();
    const status =
      rawStatus === "successful"
        ? ("SUCCEEDED" as const)
        : rawStatus === "failed"
          ? ("FAILED" as const)
          : ("PROCESSING" as const);

    return {
      validSignature: true,
      eventType,
      reference,
      status,
      rawPayload: parsed as unknown as Record<string, unknown>,
    };
  }
}

