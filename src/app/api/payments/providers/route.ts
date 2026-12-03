import { NextResponse } from "next/server";
import { getLiveFxRates } from "@/lib/payments/fx-service";
import { listPaymentProvidersLive } from "@/lib/payments/registry";
import { getResolvedWeb3Config } from "@/lib/web3/runtime-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const [providers, web3, rates] = await Promise.all([
    listPaymentProvidersLive(),
    getResolvedWeb3Config(),
    getLiveFxRates(),
  ]);
  return NextResponse.json({ providers, web3, rates });
}
