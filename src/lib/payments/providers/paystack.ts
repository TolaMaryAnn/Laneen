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

const PAYSTACK_BASE_URL = "https://api.paystack.co";

interface PaystackInitApiResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackVerifyApiResponse {
  status: boolean;
  message: string;
  data?: {
    id: number;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    channel?: string;
    paid_at?: string | null;
    gateway_response?: string;
  };
}

export class PaystackPaymentProvider implements PaymentProviderAdapter {
  readonly providerId = "PAYSTACK" as const;
  readonly displayName = "Paystack (NGN Card & Bank Transfer)";
  readonly phase = 1 as const;
  readonly supportedCurrencies = ["NGN" as const];

  private getSecretKey(): string {
    const key = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
    if (!key) {
      throw new PaymentError(
        "Paystack is not configured on the server. Set PAYSTACK_SECRET_KEY in environment variables.",
        503,
        "PAYSTACK_UNCONFIGURED"
      );
    }
    return key;
  }

  isConfigured(): boolean {
    return Boolean(process.env.PAYSTACK_SECRET_KEY?.trim());
  }

  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    if (input.currency !== "NGN") {
      throw new PaymentError(
        "Paystack adapter only settles NGN transactions.",
        400,
        "UNSUPPORTED_CURRENCY"
      );
    }

    const secretKey = this.getSecretKey();
    const amountKobo = Math.round(input.amountNgn * 100);

    const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: input.customerEmail,
        amount: amountKobo,
        currency: "NGN",
        reference: input.reference,
        callback_url: input.callbackUrl,
        channels: ["card", "bank", "bank_transfer", "ussd"],
        metadata: {
          orderId: input.orderId,
          orderNumber: input.orderNumber,
          customerName: input.customerName,
          ...input.metadata,
        },
      }),
      cache: "no-store",
    });

    const payload = (await response.json()) as PaystackInitApiResponse;
    if (!response.ok || !payload.status || !payload.data?.authorization_url) {
      throw new PaymentError(
        payload.message || "Paystack failed to initialize transaction.",
        502,
        "PAYSTACK_INIT_FAILED"
      );
    }

    return {
      provider: this.providerId,
      reference: payload.data.reference,
      status: "PENDING",
      authorizationUrl: payload.data.authorization_url,
      providerReference: payload.data.access_code,
      raw: payload.data as unknown as Record<string, unknown>,
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPaymentResult> {
    const secretKey = this.getSecretKey();
    const response = await fetch(
      `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(
        input.reference
      )}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
        cache: "no-store",
      }
    );

    const payload = (await response.json()) as PaystackVerifyApiResponse;
    if (!response.ok || !payload.status || !payload.data) {
      throw new PaymentError(
        payload.message || "Unable to verify transaction with Paystack.",
        502,
        "PAYSTACK_VERIFY_FAILED"
      );
    }

    const tx = payload.data;
    const expectedKobo = Math.round(input.expectedAmountNgn * 100);
    const amountMatches = tx.amount === expectedKobo;
    const currencyMatches = tx.currency?.toUpperCase() === "NGN";

    if (tx.status === "success" && (!amountMatches || !currencyMatches)) {
      return {
        provider: this.providerId,
        reference: tx.reference,
        status: "FAILED",
        verified: false,
        amountNgn: Math.round(tx.amount / 100),
        settledAmount: String(tx.amount),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.channel,
        failureReason: "Verified amount or currency mismatch against order total.",
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    if (tx.status === "success") {
      return {
        provider: this.providerId,
        reference: tx.reference,
        status: "SUCCEEDED",
        verified: true,
        amountNgn: Math.round(tx.amount / 100),
        settledAmount: String(tx.amount),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.channel,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    if (tx.status === "ongoing" || tx.status === "pending" || tx.status === "processing") {
      return {
        provider: this.providerId,
        reference: tx.reference,
        status: "PROCESSING",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: String(tx.amount ?? 0),
        currency: "NGN",
        providerReference: String(tx.id),
        channel: tx.channel,
        raw: tx as unknown as Record<string, unknown>,
      };
    }

    return {
      provider: this.providerId,
      reference: tx.reference,
      status: tx.status === "abandoned" ? "CANCELLED" : "FAILED",
      verified: false,
      amountNgn: input.expectedAmountNgn,
      settledAmount: String(tx.amount ?? 0),
      currency: "NGN",
      providerReference: String(tx.id),
      channel: tx.channel,
      failureReason: tx.gateway_response || `Transaction status: ${tx.status}`,
      raw: tx as unknown as Record<string, unknown>,
    };
  }

  async parseWebhook(
    headers: Headers,
    rawBody: string
  ): Promise<WebhookEventResult> {
    const signature = headers.get("x-paystack-signature")?.trim() ?? "";
    const webhookSecret =
      process.env.PAYSTACK_WEBHOOK_SECRET?.trim() ||
      process.env.PAYSTACK_SECRET_KEY?.trim() ||
      "";

    if (!webhookSecret || !signature) {
      return { validSignature: false, eventType: "invalid" };
    }

    const expectedHash = crypto
      .createHmac("sha512", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuffer = Buffer.from(signature, "utf8");
    const expectedBuffer = Buffer.from(expectedHash, "utf8");

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      return { validSignature: false, eventType: "invalid_signature" };
    }

    const parsed = JSON.parse(rawBody) as {
      event?: string;
      data?: { reference?: string; status?: string };
    };

    const eventType = parsed.event ?? "unknown";
    const reference = parsed.data?.reference;
    const status =
      eventType === "charge.success"
        ? ("SUCCEEDED" as const)
        : eventType === "charge.failed"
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

