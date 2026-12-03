import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createOrderSchema,
  newsletterSchema,
  trackOrderSchema,
} from "../src/lib/validation.js";

// ── Helpers ─────────────────────────────────────────────────────────────────

function validOrder() {
  return {
    customer: {
      fullName: "Amara Okonkwo",
      email: "amara@example.com",
      phone: "08012345678",
    },
    shipping: {
      addressLine: "14 Broad Street, Lagos Island",
      city: "Lagos Island",
      state: "Lagos",
      deliveryInstructions: "",
    },
    items: [{ variantId: "monolith-dock-stone", quantity: 1 }],
    paymentProvider: "PAYSTACK",
  };
}

// ── createOrderSchema ────────────────────────────────────────────────────────

describe("createOrderSchema", () => {
  it("accepts a valid order", () => {
    const result = createOrderSchema.safeParse(validOrder());
    assert.ok(result.success, `Expected success, got: ${JSON.stringify(result)}`);
  });

  it("rejects missing customer.fullName", () => {
    const data = validOrder();
    // @ts-expect-error intentional for test
    delete data.customer.fullName;
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("rejects too-short customer.fullName", () => {
    const data = validOrder();
    data.customer.fullName = "A";
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("rejects bad email", () => {
    const data = validOrder();
    data.customer.email = "not-an-email";
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("rejects clearly bad phone (letters)", () => {
    const data = validOrder();
    data.customer.phone = "abcdefghij";
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("accepts phone with spaces / dashes (strips them)", () => {
    const data = validOrder();
    data.customer.phone = "080 1234-5678";
    const result = createOrderSchema.safeParse(data);
    assert.ok(result.success, `Expected success, got: ${JSON.stringify(result)}`);
  });

  it("rejects non-Nigerian state", () => {
    const data = validOrder();
    data.shipping.state = "Texas";
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("accepts 'Abuja (FCT)' as a valid state", () => {
    const data = validOrder();
    data.shipping.state = "Abuja (FCT)";
    const result = createOrderSchema.safeParse(data);
    assert.ok(result.success, `Expected success, got: ${JSON.stringify(result)}`);
  });

  it("rejects empty items array", () => {
    const data = validOrder();
    data.items = [];
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("rejects item quantity of 0", () => {
    const data = validOrder();
    data.items[0].quantity = 0;
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("rejects item quantity above 20", () => {
    const data = validOrder();
    data.items[0].quantity = 21;
    const result = createOrderSchema.safeParse(data);
    assert.ok(!result.success);
  });

  it("coerces email to lowercase", () => {
    const data = validOrder();
    data.customer.email = "AMARA@EXAMPLE.COM";
    const result = createOrderSchema.safeParse(data);
    assert.ok(result.success);
    assert.equal(result.data?.customer.email, "amara@example.com");
  });

  it("defaults paymentProvider to PAYSTACK when omitted", () => {
    const data = validOrder();
    // @ts-expect-error intentional
    delete data.paymentProvider;
    const result = createOrderSchema.safeParse(data);
    assert.ok(result.success);
    assert.equal(result.data?.paymentProvider, "PAYSTACK");
  });
});

// ── newsletterSchema ─────────────────────────────────────────────────────────

describe("newsletterSchema", () => {
  it("accepts a valid email", () => {
    const result = newsletterSchema.safeParse({ email: "hello@laneen.store" });
    assert.ok(result.success);
  });

  it("rejects malformed email — no @", () => {
    const result = newsletterSchema.safeParse({ email: "notanemail" });
    assert.ok(!result.success);
  });

  it("rejects malformed email — no TLD", () => {
    const result = newsletterSchema.safeParse({ email: "user@" });
    assert.ok(!result.success);
  });

  it("rejects empty string", () => {
    const result = newsletterSchema.safeParse({ email: "" });
    assert.ok(!result.success);
  });

  it("coerces to lowercase", () => {
    const result = newsletterSchema.safeParse({ email: "HELLO@LANEEN.STORE" });
    assert.ok(result.success);
    assert.equal(result.data?.email, "hello@laneen.store");
  });
});

// ── trackOrderSchema ─────────────────────────────────────────────────────────

describe("trackOrderSchema", () => {
  it("accepts valid reference + email", () => {
    const result = trackOrderSchema.safeParse({
      orderNumber: "LAN-2024-0001",
      email: "buyer@example.com",
    });
    assert.ok(result.success);
  });

  it("normalises orderNumber to uppercase", () => {
    const result = trackOrderSchema.safeParse({
      orderNumber: "lan-2024-0001",
      email: "buyer@example.com",
    });
    assert.ok(result.success);
    assert.equal(result.data?.orderNumber, "LAN-2024-0001");
  });

  it("rejects too-short orderNumber", () => {
    const result = trackOrderSchema.safeParse({
      orderNumber: "AB",
      email: "buyer@example.com",
    });
    assert.ok(!result.success);
  });

  it("rejects bad email in track schema", () => {
    const result = trackOrderSchema.safeParse({
      orderNumber: "LAN-2024-0001",
      email: "not-valid",
    });
    assert.ok(!result.success);
  });

  it("coerces email to lowercase", () => {
    const result = trackOrderSchema.safeParse({
      orderNumber: "LAN-2024-0001",
      email: "BUYER@EXAMPLE.COM",
    });
    assert.ok(result.success);
    assert.equal(result.data?.email, "buyer@example.com");
  });
});

