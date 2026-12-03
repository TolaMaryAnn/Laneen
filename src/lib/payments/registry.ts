import { CryptoPaymentProvider } from "@/lib/payments/providers/crypto";
import { FlutterwavePaymentProvider } from "@/lib/payments/providers/flutterwave";
import { NairaSmartContractProvider } from "@/lib/payments/providers/naira-smart-contract";
import { PaystackPaymentProvider } from "@/lib/payments/providers/paystack";
import {
  PaymentError,
  type PaymentProviderAdapter,
  type PaymentProviderId,
} from "@/lib/payments/types";
import { getResolvedWeb3Config } from "@/lib/web3/runtime-config";

const providers: Record<PaymentProviderId, PaymentProviderAdapter> = {
  PAYSTACK: new PaystackPaymentProvider(),
  FLUTTERWAVE: new FlutterwavePaymentProvider(),
  CRYPTO: new CryptoPaymentProvider(),
  NAIRA_SMART_CONTRACT: new NairaSmartContractProvider(),
};

export function getPaymentProvider(
  providerId: PaymentProviderId
): PaymentProviderAdapter {
  const adapter = providers[providerId];
  if (!adapter) {
    throw new PaymentError(
      `Unsupported payment provider: ${providerId}`,
      400,
      "UNSUPPORTED_PROVIDER"
    );
  }
  return adapter;
}

export function listPaymentProviders() {
  return Object.values(providers).map((adapter) => ({
    id: adapter.providerId,
    displayName: adapter.displayName,
    phase: adapter.phase,
    supportedCurrencies: adapter.supportedCurrencies,
    configured: adapter.isConfigured(),
  }));
}

export async function listPaymentProvidersLive() {
  const web3 = await getResolvedWeb3Config();
  return Object.values(providers).map((adapter) => {
    let configured = adapter.isConfigured();
    if (adapter.providerId === "CRYPTO") {
      configured = Boolean(web3.escrowAddress);
    }
    if (adapter.providerId === "NAIRA_SMART_CONTRACT") {
      configured = Boolean(web3.escrowAddress && web3.tokens.CNGN);
    }
    return {
      id: adapter.providerId,
      displayName: adapter.displayName,
      phase: adapter.phase,
      supportedCurrencies: adapter.supportedCurrencies,
      configured,
    };
  });
}
