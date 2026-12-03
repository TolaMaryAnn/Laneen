import test from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import { FlutterwavePaymentProvider } from "../src/lib/payments/providers/flutterwave";
import { PaystackPaymentProvider } from "../src/lib/payments/providers/paystack";
import { getPaymentProvider, listPaymentProviders } from "../src/lib/payments/registry";
import { PaymentError } from "../src/lib/payments/types";

test("payment registry exposes all four active settlement rails", () => {
  const providers = listPaymentProviders();
  const ids = providers.map((p) => p.id);
  assert.deepEqual(ids, [
    "PAYSTACK",
    "FLUTTERWAVE",
    "CRYPTO",
    "NAIRA_SMART_CONTRACT",
  ]);
});

test("unconfigured payment adapters reject initialization explicitly without fake settlement", async () => {
  const prevFlw = process.env.FLUTTERWAVE_SECRET_KEY;
  const prevEscrow = process.env.LANEEN_ESCROW_ADDRESS;
  const prevPubEscrow = process.env.NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS;
  delete process.env.FLUTTERWAVE_SECRET_KEY;
  delete process.env.LANEEN_ESCROW_ADDRESS;
  delete process.env.NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS;

  const sampleInput = {
    reference: "LN-PAY-TEST-1",
    orderId: "ord-1",
    orderNumber: "LN-2026-TEST",
    amountNgn: 145000,
    currency: "NGN" as const,
    customerEmail: "test@laneen.store",
    customerName: "Test User",
    callbackUrl: "http://localhost:3000/order-confirmation",
  };

  try {
    const flwProvider = getPaymentProvider("FLUTTERWAVE");
    const cryptoProvider = getPaymentProvider("CRYPTO");
    const nairaScProvider = getPaymentProvider("NAIRA_SMART_CONTRACT");

    await assert.rejects(
      () => flwProvider.initializePayment(sampleInput),
      (err: unknown) => err instanceof PaymentError && err.statusCode === 503
    );
    await assert.rejects(
      () => cryptoProvider.initializePayment(sampleInput),
      (err: unknown) => err instanceof PaymentError && err.statusCode === 503
    );
    await assert.rejects(
      () => nairaScProvider.initializePayment(sampleInput),
      (err: unknown) => err instanceof PaymentError && err.statusCode === 503
    );
  } finally {
    if (prevFlw !== undefined) process.env.FLUTTERWAVE_SECRET_KEY = prevFlw;
    if (prevEscrow !== undefined) process.env.LANEEN_ESCROW_ADDRESS = prevEscrow;
    if (prevPubEscrow !== undefined)
      process.env.NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS = prevPubEscrow;
  }
});

test("PaystackPaymentProvider validates HMAC-SHA512 webhook signatures strictly", async () => {
  process.env.PAYSTACK_WEBHOOK_SECRET = "test_paystack_webhook_signing_key";
  const paystack = new PaystackPaymentProvider();

  const rawBody = JSON.stringify({
    event: "charge.success",
    data: { reference: "LN-PAY-1234", status: "success" },
  });

  const validSig = crypto
    .createHmac("sha512", process.env.PAYSTACK_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const validHeaders = new Headers({ "x-paystack-signature": validSig });
  const validResult = await paystack.parseWebhook(validHeaders, rawBody);
  assert.equal(validResult.validSignature, true);
  assert.equal(validResult.reference, "LN-PAY-1234");
  assert.equal(validResult.status, "SUCCEEDED");

  const badHeaders = new Headers({
    "x-paystack-signature": "0".repeat(validSig.length),
  });
  const badResult = await paystack.parseWebhook(badHeaders, rawBody);
  assert.equal(badResult.validSignature, false);
});

test("FlutterwavePaymentProvider validates verif-hash webhook signatures strictly", async () => {
  process.env.FLUTTERWAVE_WEBHOOK_HASH = "flw_hash_secret_987654";
  const flw = new FlutterwavePaymentProvider();

  const rawBody = JSON.stringify({
    event: "charge.completed",
    data: { tx_ref: "LN-PAY-FLW-99", status: "successful", id: 554123 },
  });

  const validHeaders = new Headers({ "verif-hash": "flw_hash_secret_987654" });
  const validResult = await flw.parseWebhook(validHeaders, rawBody);
  assert.equal(validResult.validSignature, true);
  assert.equal(validResult.reference, "LN-PAY-FLW-99");
  assert.equal(validResult.status, "SUCCEEDED");

  const badHeaders = new Headers({ "verif-hash": "tampered_secret_value" });
  const badResult = await flw.parseWebhook(badHeaders, rawBody);
  assert.equal(badResult.validSignature, false);
});
