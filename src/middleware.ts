import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Security middleware applied to every page and API response.
 * Permits Paystack, Flutterwave, and configured EVM public RPC origins cleanly.
 */
export function middleware(request: NextRequest) {
  void request;
  const response = NextResponse.next();
  const headers = response.headers;

  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(self)"
  );

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.paystack.co https://checkout.flutterwave.com",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://api.paystack.co https://api.flutterwave.com https://api.coingecko.com https://mainnet.base.org https://sepolia.base.org https://polygon-rpc.com https://cloudflare-eth.com https://bsc-dataseed.binance.org https://rpc.sepolia.org http://127.0.0.1:8545",
    "frame-src 'self' https://checkout.paystack.com https://checkout.flutterwave.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|uploads/).*)",
  ],
};
