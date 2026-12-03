import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "laneen_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export class AdminAuthError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = "AdminAuthError";
    this.statusCode = statusCode;
  }
}

interface AdminConfig {
  email: string;
  password: string;
  secret: string;
}

function getAdminConfig(): AdminConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";

  if (!email || !password || secret.length < 16) {
    return null;
  }
  return { email, password, secret };
}

export function isAdminAuthConfigured(): boolean {
  return getAdminConfig() !== null;
}

function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email: string, password: string): {
  valid: boolean;
  configured: boolean;
  normalizedEmail: string;
} {
  const cfg = getAdminConfig();
  if (!cfg) {
    return { valid: false, configured: false, normalizedEmail: "" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const emailMatch = constantTimeCompare(normalizedEmail, cfg.email);
  const passwordMatch = constantTimeCompare(password, cfg.password);

  return {
    valid: emailMatch && passwordMatch,
    configured: true,
    normalizedEmail: cfg.email,
  };
}

export function createAdminSessionToken(email: string): string {
  const cfg = getAdminConfig();
  if (!cfg) {
    throw new AdminAuthError(
      "Admin authentication environment variables are not configured.",
      503
    );
  }

  const payload = JSON.stringify({
    email,
    exp: Date.now() + SESSION_TTL_MS,
  });
  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", cfg.secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null
): { email: string } | null {
  if (!token) return null;
  const cfg = getAdminConfig();
  if (!cfg) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", cfg.secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!constantTimeCompare(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as { email?: string; exp?: number };

    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }

    if (!constantTimeCompare(parsed.email, cfg.email)) {
      return null;
    }

    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function requireAdminSession(): Promise<{ email: string }> {
  const session = await getAdminSession();
  if (!session) {
    throw new AdminAuthError("Unauthorized administrator session.", 401);
  }
  return session;
}
