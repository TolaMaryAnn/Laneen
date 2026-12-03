import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { createPendingOrder, trackOrderLookup } from "../src/lib/store-service";
import { adminUpdateOrder, getAdminSummaryData } from "../src/lib/admin-service";
import { readLocalStore } from "../src/lib/local-store";

test("durable local store creates pending order, reserves stock, tracks order, and updates summary cleanly", async () => {
  const prevDb = process.env.DATABASE_URL;
  const tempFile = path.join(
    os.tmpdir(),
    `laneen-test-store-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
  );
  delete process.env.DATABASE_URL;
  process.env.LANEEN_STORE_FILE = tempFile;

  try {
    const initial = await readLocalStore();
    const targetVariant = initial.variants[0];
    const initialInv = initial.inventories.find(
      (i) => i.variantId === targetVariant.id
    )!;
    const beforeReserved = initialInv.reserved;

    const order = await createPendingOrder({
      customer: {
        fullName: "Tunde Bakare",
        email: "tunde@example.ng",
        phone: "+2348031112233",
      },
      shipping: {
        addressLine: "14 Bourdillon Road, Ikoyi",
        city: "Ikoyi",
        state: "Lagos",
        deliveryInstructions: "Gate 2",
      },
      items: [{ variantId: targetVariant.id, quantity: 1 }],
      paymentProvider: "PAYSTACK",
    });

    assert.ok(order.orderNumber.startsWith("LN-"));
    assert.equal(order.status, "PENDING_PAYMENT");
    assert.equal(order.paymentStatus, "PENDING");

    const afterOrder = await readLocalStore();
    const updatedInv = afterOrder.inventories.find(
      (i) => i.variantId === targetVariant.id
    )!;
    assert.equal(updatedInv.reserved, beforeReserved + 1);

    const tracked = await trackOrderLookup(order.orderNumber, "TUNDE@EXAMPLE.NG");
    assert.equal(tracked.orderNumber, order.orderNumber);
    assert.equal(tracked.items.length, 1);

    const updated = await adminUpdateOrder(order.orderId, {
      status: "SHIPPED",
      trackingCode: "DHL-NG-4412",
    });
    assert.equal(updated?.status, "SHIPPED");
    assert.equal(updated?.shippingInfo?.trackingCode, "DHL-NG-4412");

    const summary = await getAdminSummaryData();
    assert.equal(summary.totalOrdersCount, 1);
  } finally {
    delete process.env.LANEEN_STORE_FILE;
    if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    await fs.rm(tempFile, { force: true });
  }
});

