import { zeroAddress } from "viem";
import { getLiveFxRates, quoteOnChainAmount } from "@/lib/payments/fx-service";
import {
  PaymentError,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProviderAdapter,
  type VerifiedPaymentResult,
  type VerifyPaymentInput,
} from "@/lib/payments/types";
import { getChainProfile, resolveEscrowContractAddress, resolveTokenAddress } from "@/lib/web3/chain-config";
import {
  computeOrderIdHash,
  verifyEscrowTransactionOnChain,
} from "@/lib/web3/escrow-service";
import { getResolvedWeb3Config } from "@/lib/web3/runtime-config";

/**
 * Live Web3 Crypto Checkout Adapter (USDC · USDT · ETH via LaneenCheckoutEscrow).
 * Quotes deterministic token base units from live NGN/USD/ETH rates and settles
 * strictly by verifying `OrderPaid` event logs on the configured EVM chain RPC.
 */
export class CryptoPaymentProvider implements PaymentProviderAdapter {
  readonly providerId = "CRYPTO" as const;
  readonly displayName = "On-Chain Wallet (USDC · USDT · ETH Smart Contract)";
  readonly phase = 2 as const;
  readonly supportedCurrencies = ["USDC" as const, "USDT" as const, "ETH" as const];

  isConfigured(): boolean {
    const chainId = Number(
      process.env.WEB3_CHAIN_ID?.trim() ||
        process.env.NEXT_PUBLIC_WEB3_CHAIN_ID?.trim() ||
        "8453"
    );
    return Boolean(resolveEscrowContractAddress(chainId));
  }

  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    const requestedChainId =
      typeof input.metadata?.chainId === "number"
        ? input.metadata.chainId
        : undefined;
    const requestedAsset =
      input.metadata?.asset === "USDC" ||
      input.metadata?.asset === "USDT" ||
      input.metadata?.asset === "ETH"
        ? input.metadata.asset
        : "USDC";

    const web3Config = await getResolvedWeb3Config(requestedChainId);
    const chain = getChainProfile(web3Config.chainId);
    const contractAddress =
      resolveEscrowContractAddress(chain.chainId) ?? web3Config.escrowAddress;

    if (!contractAddress) {
      throw new PaymentError(
        `LaneenCheckoutEscrow smart contract is not deployed on ${chain.name} yet. Deploy it via Admin → Smart Contract or set NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS.`,
        503,
        "ESCROW_CONTRACT_UNCONFIGURED"
      );
    }

    const tokenAddress =
      requestedAsset === "ETH"
        ? zeroAddress
        : resolveTokenAddress(chain.chainId, requestedAsset) ??
          web3Config.tokens[requestedAsset];

    if (requestedAsset !== "ETH" && !tokenAddress) {
      throw new PaymentError(
        `${requestedAsset} token address is not configured on ${chain.name}. Switch to ETH or configure ${requestedAsset}_CONTRACT_ADDRESS.`,
        400,
        "TOKEN_UNCONFIGURED"
      );
    }

    const rates = await getLiveFxRates();
    const quote = quoteOnChainAmount({
      amountNgn: input.amountNgn,
      asset: requestedAsset,
      rates,
    });
    const orderIdHash = computeOrderIdHash(input.reference);

    return {
      provider: this.providerId,
      reference: input.reference,
      status: "PENDING",
      providerReference: orderIdHash,
      web3: {
        blockchainNetwork: `${chain.name} (${chain.chainId})`,
        chainId: chain.chainId,
        smartContractRef: contractAddress,
        tokenStandard: requestedAsset === "ETH" ? "NATIVE" : "ERC20",
        asset: requestedAsset,
        tokenAddress: tokenAddress ?? zeroAddress,
        amountUnits: quote.amountUnits,
        amountDisplay: quote.amountDisplay,
        decimals: quote.decimals,
        orderIdHash,
        explorerUrl: chain.explorerUrl,
      },
      raw: {
        quote,
        rates,
        chainId: chain.chainId,
        chainName: chain.name,
        contractAddress,
        tokenAddress: tokenAddress ?? zeroAddress,
        orderIdHash,
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPaymentResult> {
    const txHash = input.web3?.onChainTxHash?.trim();
    const chainId = input.web3?.chainId;
    const contractAddress = input.web3?.smartContractRef?.trim();
    const expectedAmountUnits = input.web3?.amountUnits;
    const expectedTokenAddress = input.web3?.tokenAddress;
    const expectedAsset = input.web3?.asset ?? "USDC";

    if (!txHash || !chainId || !contractAddress || !expectedAmountUnits) {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "PROCESSING",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: "0",
        currency: expectedAsset,
        failureReason:
          "Awaiting signed wallet transaction hash on LaneenCheckoutEscrow.",
      };
    }

    const check = await verifyEscrowTransactionOnChain({
      chainId,
      contractAddress,
      txHash,
      expectedReference: input.reference,
      expectedTokenAddress,
      expectedMinAmountUnits: expectedAmountUnits,
      expectedMinNgnAmount: input.expectedAmountNgn,
    });

    if (check.status === "PROCESSING") {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "PROCESSING",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: "0",
        currency: expectedAsset,
        web3: {
          ...input.web3,
          onChainTxHash: txHash,
        },
        failureReason: check.failureReason,
      };
    }

    if (!check.verified || check.status === "FAILED") {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "FAILED",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: check.amountPaid ?? "0",
        currency: expectedAsset,
        web3: {
          ...input.web3,
          onChainTxHash: txHash,
        },
        failureReason: check.failureReason || "On-chain payment verification failed.",
      };
    }

    return {
      provider: this.providerId,
      reference: input.reference,
      status: "SUCCEEDED",
      verified: true,
      amountNgn: input.expectedAmountNgn,
      settledAmount: check.amountPaid ?? expectedAmountUnits,
      currency: expectedAsset,
      providerReference: txHash,
      channel: `${expectedAsset} · Escrow Contract`,
      paidAt: new Date(),
      web3: {
        ...input.web3,
        walletAddress: check.payer,
        onChainTxHash: txHash,
      },
      raw: {
        confirmations: check.confirmations,
        blockNumber: check.blockNumber,
        payer: check.payer,
        token: check.token,
        amountPaid: check.amountPaid,
      },
    };
  }
}
