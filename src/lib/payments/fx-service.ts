export interface FxRatesSnapshot {
  ngnPerUsd: number;
  usdPerEth: number;
  ngnPerEth: number;
  source: "live-api" | "env-override" | "fallback-reference";
  fetchedAt: string;
}

const DEFAULT_NGN_PER_USD = 1600;
const DEFAULT_USD_PER_ETH = 3200;

let cachedRates: { snapshot: FxRatesSnapshot; expiresAt: number } | null = null;
const CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutes

function parsePositiveNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const val = Number(raw.trim());
  return Number.isFinite(val) && val > 0 ? val : null;
}

/**
 * Fetches live ETH/USD and USD/NGN rates for quoting crypto/smart-contract checkout amounts.
 * Respects explicit env overrides (LANEEN_USD_NGN_RATE, LANEEN_ETH_USD_RATE) when set.
 * cNGN is always quoted 1:1 against NGN (no FX spread needed).
 */
export async function getLiveFxRates(): Promise<FxRatesSnapshot> {
  const envNgnPerUsd = parsePositiveNumber(process.env.LANEEN_USD_NGN_RATE);
  const envUsdPerEth = parsePositiveNumber(process.env.LANEEN_ETH_USD_RATE);

  if (envNgnPerUsd && envUsdPerEth) {
    return {
      ngnPerUsd: envNgnPerUsd,
      usdPerEth: envUsdPerEth,
      ngnPerEth: envNgnPerUsd * envUsdPerEth,
      source: "env-override",
      fetchedAt: new Date().toISOString(),
    };
  }

  if (cachedRates && Date.now() < cachedRates.expiresAt) {
    return cachedRates.snapshot;
  }

  let ngnPerUsd = envNgnPerUsd ?? DEFAULT_NGN_PER_USD;
  let usdPerEth = envUsdPerEth ?? DEFAULT_USD_PER_ETH;
  let source: FxRatesSnapshot["source"] = "fallback-reference";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum,tether&vs_currencies=usd,ngn",
      {
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as {
        ethereum?: { usd?: number; ngn?: number };
        tether?: { ngn?: number };
      };

      const fetchedNgn = json.tether?.ngn;
      const fetchedEthUsd = json.ethereum?.usd;

      if (!envNgnPerUsd && fetchedNgn && fetchedNgn > 100) {
        ngnPerUsd = fetchedNgn;
        source = "live-api";
      }
      if (!envUsdPerEth && fetchedEthUsd && fetchedEthUsd > 100) {
        usdPerEth = fetchedEthUsd;
        source = "live-api";
      }
    }
  } catch {
    // Keep reference or env rate if offline / rate-limited
  }

  const snapshot: FxRatesSnapshot = {
    ngnPerUsd,
    usdPerEth,
    ngnPerEth: ngnPerUsd * usdPerEth,
    source: envNgnPerUsd || envUsdPerEth ? "env-override" : source,
    fetchedAt: new Date().toISOString(),
  };

  cachedRates = {
    snapshot,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return snapshot;
}

/**
 * Converts an NGN order total into deterministic on-chain base units (bigint string).
 * - CNGN: 6 decimals, 1 cNGN == 1 NGN (NGN * 10^6)
 * - USDC / USDT: 6 decimals, NGN / ngnPerUsd * 10^6 (rounded up to prevent underpayment)
 * - ETH: 18 decimals, NGN / ngnPerEth * 10^18 (wei, rounded up)
 */
export function quoteOnChainAmount(params: {
  amountNgn: number;
  asset: "CNGN" | "USDC" | "USDT" | "ETH";
  rates: FxRatesSnapshot;
}): {
  asset: "CNGN" | "USDC" | "USDT" | "ETH";
  decimals: number;
  amountUnits: string;
  amountDisplay: string;
} {
  const { amountNgn, asset, rates } = params;

  if (asset === "CNGN") {
    const decimals = 6;
    const units = BigInt(Math.round(amountNgn)) * BigInt(10 ** decimals);
    return {
      asset,
      decimals,
      amountUnits: units.toString(),
      amountDisplay: amountNgn.toLocaleString("en-NG"),
    };
  }

  if (asset === "USDC" || asset === "USDT") {
    const decimals = 6;
    const rawUsd = amountNgn / rates.ngnPerUsd;
    const microUnits = Math.ceil(rawUsd * 10 ** decimals);
    return {
      asset,
      decimals,
      amountUnits: String(Math.max(1, microUnits)),
      amountDisplay: (microUnits / 10 ** decimals).toFixed(2),
    };
  }

  // Native ETH (18 decimals) — convert via gwei precision so BigInt never overflows IEEE-754 float precision
  const decimals = 18;
  const rawEth = amountNgn / rates.ngnPerEth;
  const gweiUnits = Math.ceil(rawEth * 1e9);
  const weiUnits = BigInt(Math.max(1, gweiUnits)) * BigInt(1e9);
  return {
    asset,
    decimals,
    amountUnits: weiUnits.toString(),
    amountDisplay: rawEth.toFixed(6),
  };
}

