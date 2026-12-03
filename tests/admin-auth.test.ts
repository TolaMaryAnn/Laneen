import test from "node:test";
import assert from "node:assert/strict";
import {
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "../src/lib/admin-auth";

test("admin credentials verification checks env safely without hardcoded fallback", () => {
  process.env.ADMIN_EMAIL = "owner@laneen.store";
  process.env.ADMIN_PASSWORD = "SuperSecurePassword!2026";
  process.env.ADMIN_SESSION_SECRET = "0123456789abcdef0123456789abcdef";

  const valid = verifyAdminCredentials("OWNER@laneen.store", "SuperSecurePassword!2026");
  assert.equal(valid.configured, true);
  assert.equal(valid.valid, true);

  const wrong = verifyAdminCredentials("owner@laneen.store", "wrongpass");
  assert.equal(wrong.valid, false);
});

test("admin session tokens sign, verify, and reject tampered payloads", () => {
  process.env.ADMIN_EMAIL = "owner@laneen.store";
  process.env.ADMIN_PASSWORD = "SuperSecurePassword!2026";
  process.env.ADMIN_SESSION_SECRET = "0123456789abcdef0123456789abcdef";

  const token = createAdminSessionToken("owner@laneen.store");
  const verified = verifyAdminSessionToken(token);
  assert.deepEqual(verified, { email: "owner@laneen.store" });

  const [payload, sig] = token.split(".");
  const tampered = `${payload}.${sig.slice(0, -2)}AA`;
  assert.equal(verifyAdminSessionToken(tampered), null);
});
