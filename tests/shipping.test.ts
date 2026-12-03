import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateShipping,
  FREE_LAGOS_THRESHOLD_NGN,
} from "../src/lib/shipping.js";

describe("calculateShipping", () => {
  // ── Lagos ──────────────────────────────────────────────────────────────────

  it("Lagos below free-delivery threshold → fee ₦3,500", () => {
    const result = calculateShipping("Lagos", FREE_LAGOS_THRESHOLD_NGN - 1);
    assert.equal(result.feeNgn, 3500);
    assert.equal(result.isComplimentary, false);
    assert.match(result.zoneLabel, /Lagos/);
  });

  it("Lagos at exactly the free-delivery threshold → complimentary", () => {
    const result = calculateShipping("Lagos", FREE_LAGOS_THRESHOLD_NGN);
    assert.equal(result.feeNgn, 0);
    assert.equal(result.isComplimentary, true);
  });

  it("Lagos above the free-delivery threshold → complimentary", () => {
    const result = calculateShipping("Lagos", FREE_LAGOS_THRESHOLD_NGN + 50000);
    assert.equal(result.feeNgn, 0);
    assert.equal(result.isComplimentary, true);
  });

  // ── South-West & FCT ───────────────────────────────────────────────────────

  it("Ogun → fee ₦6,500", () => {
    const result = calculateShipping("Ogun", 50000);
    assert.equal(result.feeNgn, 6500);
    assert.equal(result.isComplimentary, false);
  });

  it("Abuja (FCT) → fee ₦6,500", () => {
    const result = calculateShipping("Abuja (FCT)", 100000);
    assert.equal(result.feeNgn, 6500);
    assert.equal(result.isComplimentary, false);
    assert.match(result.zoneLabel, /Abuja/);
  });

  it("Oyo → fee ₦6,500", () => {
    const result = calculateShipping("Oyo", 80000);
    assert.equal(result.feeNgn, 6500);
  });

  it("Ondo → fee ₦6,500", () => {
    const result = calculateShipping("Ondo", 80000);
    assert.equal(result.feeNgn, 6500);
  });

  it("Ekiti → fee ₦6,500", () => {
    const result = calculateShipping("Ekiti", 80000);
    assert.equal(result.feeNgn, 6500);
  });

  it("Osun → fee ₦6,500", () => {
    const result = calculateShipping("Osun", 80000);
    assert.equal(result.feeNgn, 6500);
  });

  // ── Nationwide ─────────────────────────────────────────────────────────────

  it("Kano → fee ₦8,000", () => {
    const result = calculateShipping("Kano", 50000);
    assert.equal(result.feeNgn, 8000);
    assert.equal(result.isComplimentary, false);
    assert.match(result.zoneLabel, /Nationwide/i);
  });

  it("Rivers → fee ₦8,000", () => {
    const result = calculateShipping("Rivers", 150000);
    assert.equal(result.feeNgn, 8000);
  });

  it("Kaduna → fee ₦8,000", () => {
    const result = calculateShipping("Kaduna", 150000);
    assert.equal(result.feeNgn, 8000);
  });

  // ── Empty cart stub ────────────────────────────────────────────────────────

  it("Empty cart (subtotal 0) → feeNgn 0, default stub label", () => {
    const result = calculateShipping("Lagos", 0);
    assert.equal(result.feeNgn, 0);
    assert.equal(result.isComplimentary, false);
    assert.ok(result.estimatedDelivery.length > 0);
  });

  it("Negative subtotal treated as empty cart → feeNgn 0", () => {
    const result = calculateShipping("Kano", -100);
    assert.equal(result.feeNgn, 0);
    assert.equal(result.isComplimentary, false);
  });

  // ── Structural checks ──────────────────────────────────────────────────────

  it("All results have required shape", () => {
    const states = ["Lagos", "Ogun", "Abuja (FCT)", "Kano", "Rivers"];
    for (const state of states) {
      const r = calculateShipping(state, 100000);
      assert.ok(typeof r.feeNgn === "number");
      assert.ok(typeof r.zoneLabel === "string" && r.zoneLabel.length > 0);
      assert.ok(
        typeof r.estimatedDelivery === "string" &&
          r.estimatedDelivery.length > 0
      );
      assert.ok(typeof r.isComplimentary === "boolean");
    }
  });
});

