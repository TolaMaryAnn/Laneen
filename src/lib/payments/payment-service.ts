import crypto from "crypto";
import { Prisma } from "@prisma/client";
import {
  generateLocalId,
  mutateLocalStore,
  readLocalStore,
} from "@/lib/local-store";
import { getPaymentProvider } from "@/lib/payments/registry";
import {
  PaymentError,
  type PaymentCurrency,
  type PaymentProviderId,
  type VerifiedPaymentResult,
  type Web3PaymentMetadata,
} from "@/lib/payments/types";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function generatePaymentReference(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `LN-PAY-${ts}-${rand}`;
}

export function getAppBaseUrl(requestOrigin?: string): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    requestOrigin ||
    "http://localhost:3000"
  );
}

export async function initializeOrderPayment(params: {
  orderId: string;
  provider?: PaymentProviderId;
  asset?: PaymentCurrency;
  chainId?: number;
  callbackBaseUrl: string;
}) {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const order = store.orders.find((o) => o.id === params.orderId);
    if (!order) {
      throw new PaymentError("Order not found.", 404, "ORDER_NOT_FOUND");
    }
    if (order.paymentStatus === "SUCCEEDED") {
      throw new PaymentError(
        "This order has already been paid and confirmed.",
        409,
        "ALREADY_PAID"
      );
    }
    if (order.status === "CANCELLED") {
      throw new PaymentError(
        "Cancelled orders cannot be paid. Please place a new order.",
        409,
        "ORDER_CANCELLED"
      );
    }

    const customer = store.customers.find((c) => c.id === order.customerId)!;
    const orderItems = store.orderItems.filter((i) => i.orderId === order.id);

    const providerId: PaymentProviderId =
      params.provider ?? (order.paymentProvider as PaymentProviderId);
    const adapter = getPaymentProvider(providerId);

    const reference = generatePaymentReference();
    const callbackUrl = `${params.callbackBaseUrl.replace(/\/$/, "")}/order-confirmation?reference=${encodeURIComponent(reference)}`;

    const paymentCurrency: PaymentCurrency =
      providerId === "NAIRA_SMART_CONTRACT"
        ? "CNGN"
        : providerId === "CRYPTO"
          ? params.asset && params.asset !== "NGN" && params.asset !== "CNGN"
            ? params.asset
            : "USDC"
          : "NGN";

    const initResult = await adapter.initializePayment({
      reference,
      orderId: order.id,
      orderNumber: order.orderNumber,
      amountNgn: order.totalNgn,
      currency: paymentCurrency,
      customerEmail: customer.email,
      customerName: customer.fullName,
      callbackUrl,
      metadata: {
        itemCount: orderItems.reduce((sum, i) => sum + i.quantity, 0),
        asset: params.asset,
        chainId: params.chainId,
      },
    });

    const payment = await mutateLocalStore((draft) => {
      const now = new Date().toISOString();
      const targetOrder = draft.orders.find((o) => o.id === order.id);
      if (targetOrder) {
        targetOrder.paymentProvider = providerId;
        targetOrder.updatedAt = now;
      }

      const record = {
        id: generateLocalId("pay"),
        orderId: order.id,
        provider: providerId,
        status: initResult.status,
        currency: paymentCurrency,
        amountNgn: order.totalNgn,
        settledAmount: null,
        reference: initResult.reference,
        providerReference: initResult.providerReference ?? null,
        authorizationUrl: initResult.authorizationUrl ?? null,
        channel: null,
        paidAt: null,
        blockchainNetwork: initResult.web3?.blockchainNetwork ?? null,
        walletAddress: initResult.web3?.walletAddress ?? null,
        onChainTxHash: initResult.web3?.onChainTxHash ?? null,
        smartContractRef: initResult.web3?.smartContractRef ?? null,
        metadata: {
          ...(initResult.raw ?? {}),
          ...(initResult.web3 ? { web3: initResult.web3 } : {}),
        },
        webhookEvents: [],
        createdAt: now,
        updatedAt: now,
      };
      draft.payments.push(record);
      return record;
    });

    return {
      paymentId: payment.id,
      reference: payment.reference,
      provider: payment.provider,
      status: payment.status,
      authorizationUrl: payment.authorizationUrl,
      orderNumber: order.orderNumber,
      amountNgn: payment.amountNgn,
      web3: initResult.web3 ?? null,
    };
  }

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      customer: true,
      items: true,
    },
  });

  if (!order) {
    throw new PaymentError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  if (order.paymentStatus === "SUCCEEDED") {
    throw new PaymentError(
      "This order has already been paid and confirmed.",
      409,
      "ALREADY_PAID"
    );
  }

  if (order.status === "CANCELLED") {
    throw new PaymentError(
      "Cancelled orders cannot be paid. Please place a new order.",
      409,
      "ORDER_CANCELLED"
    );
  }

  const providerId: PaymentProviderId =
    params.provider ?? (order.paymentProvider as PaymentProviderId);
  const adapter = getPaymentProvider(providerId);

  const reference = generatePaymentReference();
  const callbackUrl = `${params.callbackBaseUrl.replace(/\/$/, "")}/order-confirmation?reference=${encodeURIComponent(reference)}`;

  const paymentCurrency: PaymentCurrency =
    providerId === "NAIRA_SMART_CONTRACT"
      ? "CNGN"
      : providerId === "CRYPTO"
        ? params.asset && params.asset !== "NGN" && params.asset !== "CNGN"
          ? params.asset
          : "USDC"
        : "NGN";

  const initResult = await adapter.initializePayment({
    reference,
    orderId: order.id,
    orderNumber: order.orderNumber,
    amountNgn: order.totalNgn,
    currency: paymentCurrency,
    customerEmail: order.customer.email,
    customerName: order.customer.fullName,
    callbackUrl,
    metadata: {
      itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
      asset: params.asset,
      chainId: params.chainId,
    },
  });

  const payment = await prisma.$transaction(async (tx) => {
    if (order.paymentProvider !== providerId) {
      await tx.order.update({
        where: { id: order.id },
        data: { paymentProvider: providerId },
      });
    }

    return tx.payment.create({
      data: {
        orderId: order.id,
        provider: providerId,
        status: initResult.status,
        currency: paymentCurrency,
        amountNgn: order.totalNgn,
        reference: initResult.reference,
        providerReference: initResult.providerReference,
        authorizationUrl: initResult.authorizationUrl,
        blockchainNetwork: initResult.web3?.blockchainNetwork,
        walletAddress: initResult.web3?.walletAddress,
        onChainTxHash: initResult.web3?.onChainTxHash,
        smartContractRef: initResult.web3?.smartContractRef,
        metadata: {
          ...(initResult.raw ?? {}),
          ...(initResult.web3 ? { web3: initResult.web3 } : {}),
        } as unknown as Prisma.InputJsonValue,
      },
    });
  });

  return {
    paymentId: payment.id,
    reference: payment.reference,
    provider: payment.provider,
    status: payment.status,
    authorizationUrl: payment.authorizationUrl,
    orderNumber: order.orderNumber,
    amountNgn: payment.amountNgn,
    web3: initResult.web3 ?? null,
  };
}

function extractStoredWeb3Meta(
  metadata: unknown,
  fallbackTxHash?: string | null,
  smartContractRef?: string | null
): Web3PaymentMetadata | undefined {
  if (!metadata || typeof metadata !== "object") {
    return fallbackTxHash || smartContractRef
      ? {
        onChainTxHash: fallbackTxHash ?? undefined,
        smartContractRef: smartContractRef ?? undefined,
      }
      : undefined;
  }

  const m = metadata as Record<string, unknown>;
  const web3 =
    m.web3 && typeof m.web3 === "object"
      ? (m.web3 as Web3PaymentMetadata)
      : ({} as Web3PaymentMetadata);

  return {
    ...web3,
    smartContractRef: web3.smartContractRef ?? smartContractRef ?? undefined,
    onChainTxHash: fallbackTxHash ?? web3.onChainTxHash,
  };
}

export async function verifyAndSettlePayment(
  reference: string,
  options?: {
    providerTransactionId?: string;
    txHash?: string;
    walletAddress?: string;
  }
) {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const existingPayment = store.payments.find(
      (p) => p.reference === reference
    );
    if (!existingPayment) {
      throw new PaymentError(
        "Payment transaction reference not found.",
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    const order = store.orders.find((o) => o.id === existingPayment.orderId)!;
    const customer = store.customers.find((c) => c.id === order.customerId)!;
    const items = store.orderItems.filter((i) => i.orderId === order.id);
    const shippingInfo =
      store.shippingInfos.find((s) => s.orderId === order.id) ?? null;

    if (existingPayment.status === "SUCCEEDED") {
      return {
        idempotent: true,
        payment: existingPayment,
        order: { ...order, customer, items, shippingInfo },
      };
    }

    const adapter = getPaymentProvider(
      existingPayment.provider as PaymentProviderId
    );
    const storedWeb3 = extractStoredWeb3Meta(
      existingPayment.metadata,
      options?.txHash ?? existingPayment.onChainTxHash,
      existingPayment.smartContractRef
    );

    const verified: VerifiedPaymentResult = await adapter.verifyPayment({
      reference: existingPayment.reference,
      expectedAmountNgn: existingPayment.amountNgn,
      expectedCurrency: existingPayment.currency as PaymentCurrency,
      providerTransactionId: options?.providerTransactionId,
      web3: storedWeb3
        ? {
          ...storedWeb3,
          walletAddress:
            options?.walletAddress ?? storedWeb3.walletAddress,
        }
        : undefined,
    });

    const settled = await mutateLocalStore((draft) => {
      const now = new Date().toISOString();
      const freshPay = draft.payments.find((p) => p.id === existingPayment.id);
      if (!freshPay) {
        throw new PaymentError(
          "Payment record disappeared.",
          404,
          "PAYMENT_NOT_FOUND"
        );
      }
      if (freshPay.status === "SUCCEEDED") {
        return freshPay;
      }

      const freshOrder = draft.orders.find((o) => o.id === freshPay.orderId)!;
      const freshItems = draft.orderItems.filter(
        (i) => i.orderId === freshPay.orderId
      );

      if (verified.verified && verified.status === "SUCCEEDED") {
        for (const item of freshItems) {
          const inv = draft.inventories.find(
            (i) => i.variantId === item.variantId
          );
          if (inv) {
            inv.quantity = Math.max(0, inv.quantity - item.quantity);
            inv.reserved = Math.max(0, inv.reserved - item.quantity);
            inv.updatedAt = now;
          }
        }

        freshPay.status = "SUCCEEDED";
        freshPay.settledAmount = verified.settledAmount;
        freshPay.providerReference =
          verified.providerReference ?? freshPay.providerReference;
        freshPay.channel = verified.channel ?? freshPay.channel;
        freshPay.paidAt = (verified.paidAt ?? new Date()).toISOString();
        freshPay.onChainTxHash =
          verified.web3?.onChainTxHash ??
          options?.txHash ??
          freshPay.onChainTxHash;
        freshPay.blockchainNetwork =
          verified.web3?.blockchainNetwork ?? freshPay.blockchainNetwork;
        freshPay.walletAddress =
          verified.web3?.walletAddress ??
          options?.walletAddress ??
          freshPay.walletAddress;
        freshPay.smartContractRef =
          verified.web3?.smartContractRef ?? freshPay.smartContractRef;
        freshPay.metadata = {
          ...(freshPay.metadata ?? {}),
          ...(verified.raw ?? {}),
        };
        freshPay.updatedAt = now;

        freshOrder.status = "CONFIRMED";
        freshOrder.paymentStatus = "SUCCEEDED";
        freshOrder.updatedAt = now;
        return freshPay;
      }

      const wasActiveReservation =
        freshPay.status === "PENDING" || freshPay.status === "PROCESSING";
      const isTerminalFailure =
        verified.status === "FAILED" || verified.status === "CANCELLED";

      if (wasActiveReservation && isTerminalFailure) {
        for (const item of freshItems) {
          const inv = draft.inventories.find(
            (i) => i.variantId === item.variantId
          );
          if (inv && inv.reserved > 0) {
            inv.reserved = Math.max(0, inv.reserved - item.quantity);
            inv.updatedAt = now;
          }
        }
      }

      freshPay.status = verified.status;
      freshPay.channel = verified.channel ?? freshPay.channel;
      freshPay.providerReference =
        verified.providerReference ?? freshPay.providerReference;
      if (options?.txHash) freshPay.onChainTxHash = options.txHash;
      if (options?.walletAddress)
        freshPay.walletAddress = options.walletAddress;
      freshPay.metadata = {
        ...(freshPay.metadata ?? {}),
        ...(verified.raw ?? {}),
      };
      freshPay.updatedAt = now;

      freshOrder.paymentStatus = verified.status;
      freshOrder.updatedAt = now;
      return freshPay;
    });

    const refreshed = await readLocalStore();
    const updatedOrder = refreshed.orders.find((o) => o.id === order.id)!;

    return {
      idempotent: false,
      payment: settled,
      order: {
        ...updatedOrder,
        customer,
        items,
        shippingInfo,
      },
      failureReason: verified.failureReason,
    };
  }

  const existingPayment = await prisma.payment.findUnique({
    where: { reference },
    include: {
      order: {
        include: {
          customer: true,
          items: true,
          shippingInfo: true,
        },
      },
    },
  });

  if (!existingPayment) {
    throw new PaymentError(
      "Payment transaction reference not found.",
      404,
      "PAYMENT_NOT_FOUND"
    );
  }

  if (existingPayment.status === "SUCCEEDED") {
    return {
      idempotent: true,
      payment: existingPayment,
      order: existingPayment.order,
    };
  }

  const adapter = getPaymentProvider(
    existingPayment.provider as PaymentProviderId
  );

  const storedWeb3 = extractStoredWeb3Meta(
    existingPayment.metadata,
    options?.txHash ?? existingPayment.onChainTxHash,
    existingPayment.smartContractRef
  );

  const verified = await adapter.verifyPayment({
    reference: existingPayment.reference,
    expectedAmountNgn: existingPayment.amountNgn,
    expectedCurrency: existingPayment.currency as PaymentCurrency,
    providerTransactionId: options?.providerTransactionId,
    web3: storedWeb3
      ? {
        ...storedWeb3,
        walletAddress:
          options?.walletAddress ?? storedWeb3.walletAddress,
      }
      : undefined,
  });

  const settled = await prisma.$transaction(async (tx) => {
    const freshPayment = await tx.payment.findUnique({
      where: { id: existingPayment.id },
      include: {
        order: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!freshPayment) {
      throw new PaymentError(
        "Payment record disappeared.",
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    if (freshPayment.status === "SUCCEEDED") {
      return freshPayment;
    }

    if (verified.verified && verified.status === "SUCCEEDED") {
      for (const item of freshPayment.order.items) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
        });
        if (inv) {
          const nextQty = Math.max(0, inv.quantity - item.quantity);
          const nextReserved = Math.max(0, inv.reserved - item.quantity);
          await tx.inventory.update({
            where: { variantId: item.variantId },
            data: {
              quantity: nextQty,
              reserved: nextReserved,
            },
          });
        }
      }

      const updatedPayment = await tx.payment.update({
        where: { id: freshPayment.id },
        data: {
          status: "SUCCEEDED",
          settledAmount: verified.settledAmount,
          providerReference:
            verified.providerReference ?? freshPayment.providerReference,
          channel: verified.channel,
          paidAt: verified.paidAt ?? new Date(),
          onChainTxHash:
            verified.web3?.onChainTxHash ??
            options?.txHash ??
            freshPayment.onChainTxHash,
          blockchainNetwork:
            verified.web3?.blockchainNetwork ?? freshPayment.blockchainNetwork,
          walletAddress:
            verified.web3?.walletAddress ??
            options?.walletAddress ??
            freshPayment.walletAddress,
          smartContractRef:
            verified.web3?.smartContractRef ?? freshPayment.smartContractRef,
          metadata: {
            ...((freshPayment.metadata as Record<string, unknown> | null) ?? {}),
            ...(verified.raw ?? {}),
          } as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.order.update({
        where: { id: freshPayment.orderId },
        data: {
          status: "CONFIRMED",
          paymentStatus: "SUCCEEDED",
        },
      });

      return updatedPayment;
    }

    const wasActiveReservation =
      freshPayment.status === "PENDING" || freshPayment.status === "PROCESSING";
    const isTerminalFailure =
      verified.status === "FAILED" || verified.status === "CANCELLED";

    if (wasActiveReservation && isTerminalFailure) {
      for (const item of freshPayment.order.items) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
        });
        if (inv && inv.reserved > 0) {
          await tx.inventory.update({
            where: { variantId: item.variantId },
            data: {
              reserved: Math.max(0, inv.reserved - item.quantity),
            },
          });
        }
      }
    }

    const updatedPayment = await tx.payment.update({
      where: { id: freshPayment.id },
      data: {
        status: verified.status,
        channel: verified.channel ?? freshPayment.channel,
        providerReference:
          verified.providerReference ?? freshPayment.providerReference,
        onChainTxHash: options?.txHash ?? freshPayment.onChainTxHash,
        walletAddress: options?.walletAddress ?? freshPayment.walletAddress,
        metadata: {
          ...((freshPayment.metadata as Record<string, unknown> | null) ?? {}),
          ...(verified.raw ?? {}),
        } as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.order.update({
      where: { id: freshPayment.orderId },
      data: {
        paymentStatus: verified.status,
      },
    });

    return updatedPayment;
  });

  const refreshedOrder = await prisma.order.findUnique({
    where: { id: existingPayment.orderId },
    include: {
      customer: true,
      items: true,
      shippingInfo: true,
    },
  });

  return {
    idempotent: false,
    payment: settled,
    order: refreshedOrder ?? existingPayment.order,
    failureReason: verified.failureReason,
  };
}

export async function retryOrderPayment(params: {
  orderNumber: string;
  email?: string;
  provider?: PaymentProviderId;
  asset?: PaymentCurrency;
  chainId?: number;
  callbackBaseUrl: string;
}) {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const order = store.orders.find(
      (o) => o.orderNumber === params.orderNumber
    );
    if (!order) {
      throw new PaymentError("Order not found.", 404, "ORDER_NOT_FOUND");
    }
    const customer = store.customers.find((c) => c.id === order.customerId)!;
    if (
      params.email &&
      customer.email.toLowerCase() !== params.email.trim().toLowerCase()
    ) {
      throw new PaymentError("Order verification mismatch.", 403, "FORBIDDEN");
    }
    if (order.paymentStatus === "SUCCEEDED") {
      throw new PaymentError("Order is already paid.", 409, "ALREADY_PAID");
    }

    const lastPayment = store.payments
      .filter((p) => p.orderId === order.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const needsReservation =
      !lastPayment ||
      lastPayment.status === "FAILED" ||
      lastPayment.status === "CANCELLED";

    if (needsReservation) {
      await mutateLocalStore((draft) => {
        const items = draft.orderItems.filter((i) => i.orderId === order.id);
        for (const item of items) {
          const inv = draft.inventories.find(
            (i) => i.variantId === item.variantId
          );
          const available = (inv?.quantity ?? 0) - (inv?.reserved ?? 0);
          if (available < item.quantity) {
            throw new PaymentError(
              `Insufficient remaining stock for ${item.productName} (${item.colorName}) to retry.`,
              409,
              "INSUFFICIENT_STOCK"
            );
          }
          if (inv) {
            inv.reserved += item.quantity;
            inv.updatedAt = new Date().toISOString();
          }
        }
        const o = draft.orders.find((ord) => ord.id === order.id);
        if (o) o.paymentStatus = "PENDING";
      });
    }

    return initializeOrderPayment({
      orderId: order.id,
      provider: params.provider ?? (order.paymentProvider as PaymentProviderId),
      asset: params.asset,
      chainId: params.chainId,
      callbackBaseUrl: params.callbackBaseUrl,
    });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      customer: true,
      items: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    throw new PaymentError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  if (
    params.email &&
    order.customer.email.toLowerCase() !== params.email.trim().toLowerCase()
  ) {
    throw new PaymentError("Order verification mismatch.", 403, "FORBIDDEN");
  }

  if (order.paymentStatus === "SUCCEEDED") {
    throw new PaymentError("Order is already paid.", 409, "ALREADY_PAID");
  }

  const lastPayment = order.payments[0];
  const needsReservation =
    !lastPayment ||
    lastPayment.status === "FAILED" ||
    lastPayment.status === "CANCELLED";

  if (needsReservation) {
    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
        });
        const available = (inv?.quantity ?? 0) - (inv?.reserved ?? 0);
        if (available < item.quantity) {
          throw new PaymentError(
            `Insufficient remaining stock for ${item.productName} (${item.colorName}) to retry.`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
        await tx.inventory.update({
          where: { variantId: item.variantId },
          data: { reserved: { increment: item.quantity } },
        });
      }
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PENDING" },
      });
    });
  }

  return initializeOrderPayment({
    orderId: order.id,
    provider: params.provider ?? (order.paymentProvider as PaymentProviderId),
    asset: params.asset,
    chainId: params.chainId,
    callbackBaseUrl: params.callbackBaseUrl,
  });
}

async function handleProviderWebhook(
  providerId: "PAYSTACK" | "FLUTTERWAVE",
  headers: Headers,
  rawBody: string
) {
  const provider = getPaymentProvider(providerId);
  if (!provider.parseWebhook) {
    throw new PaymentError("Webhook parsing unsupported.", 500, "UNSUPPORTED");
  }

  const parsed = await provider.parseWebhook(headers, rawBody);
  if (!parsed.validSignature) {
    throw new PaymentError(
      `Invalid ${providerId} webhook signature.`,
      401,
      "INVALID_SIGNATURE"
    );
  }

  if (!parsed.reference) {
    return {
      handled: false,
      reason: "Webhook did not carry a transaction reference.",
    };
  }

  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const payment = store.payments.find((p) => p.reference === parsed.reference);
    if (!payment) {
      return { handled: false, reason: "Unknown transaction reference." };
    }
    await mutateLocalStore((draft) => {
      const target = draft.payments.find((p) => p.id === payment.id);
      if (target) {
        const existing = Array.isArray(target.webhookEvents)
          ? target.webhookEvents
          : [];
        target.webhookEvents = [
          ...existing,
          { event: parsed.eventType, receivedAt: new Date().toISOString() },
        ];
      }
    });

    const result = await verifyAndSettlePayment(parsed.reference);
    return {
      handled: true,
      idempotent: result.idempotent,
      status: result.payment.status,
      orderNumber: result.order.orderNumber,
    };
  }

  const payment = await prisma.payment.findUnique({
    where: { reference: parsed.reference },
  });

  if (!payment) {
    return { handled: false, reason: "Unknown transaction reference." };
  }

  const existingEvents = Array.isArray(payment.webhookEvents)
    ? payment.webhookEvents
    : [];
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      webhookEvents: [
        ...existingEvents,
        {
          event: parsed.eventType,
          receivedAt: new Date().toISOString(),
        },
      ] as unknown as Prisma.InputJsonValue,
    },
  });

  const result = await verifyAndSettlePayment(parsed.reference);
  return {
    handled: true,
    idempotent: result.idempotent,
    status: result.payment.status,
    orderNumber: result.order.orderNumber,
  };
}

export async function processPaystackWebhook(headers: Headers, rawBody: string) {
  return handleProviderWebhook("PAYSTACK", headers, rawBody);
}

export async function processFlutterwaveWebhook(
  headers: Headers,
  rawBody: string
) {
  return handleProviderWebhook("FLUTTERWAVE", headers, rawBody);
}
