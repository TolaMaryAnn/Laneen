import { getLiveFxRates, quoteOnChainAmount } from "@/lib/payments/fx-service";
import {
  PaymentError,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProviderAdapter,
  type VerifiedPaymentResult,
  type VerifyPaymentInput,
} from "@/lib/payments/types";
import {
  getChainProfile,
  resolveEscrowContractAddress,
  resolveTokenAddress,
} from "@/lib/web3/chain-config";
import {
  computeOrderIdHash,
  verifyEscrowTransactionOnChain,
} from "@/lib/web3/escrow-service";
import { getResolvedWeb3Config } from "@/lib/web3/runtime-config";

/**
 * On-Chain Naira Smart Contract Adapter (cNGN — 1:1 Nigerian Naira stablecoin
 * settled through `LaneenCheckoutEscrow.payOrderToken`).
 */
export class NairaSmartContractProvider implements PaymentProviderAdapter {
  readonly providerId = "NAIRA_SMART_CONTRACT" as const;
  readonly displayName = "cNGN Smart Contract (On-Chain Naira · 1:1)";
  readonly phase = 2 as const;
  readonly supportedCurrencies = ["CNGN" as const];

  isConfigured(): boolean {
    const chainId = Number(
      process.env.WEB3_CHAIN_ID?.trim() ||
        process.env.NEXT_PUBLIC_WEB3_CHAIN_ID?.trim() ||
        "8453"
    );
    return Boolean(
      resolveEscrowContractAddress(chainId) &&
        resolveTokenAddress(chainId, "CNGN")
    );
  }

  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    const requestedChainId =
      typeof input.metadata?.chainId === "number"
        ? input.metadata.chainId
        : undefined;

    const web3Config = await getResolvedWeb3Config(requestedChainId);
    const chain = getChainProfile(web3Config.chainId);
    const contractAddress =
      resolveEscrowContractAddress(chain.chainId) ?? web3Config.escrowAddress;

    if (!contractAddress) {
      throw new PaymentError(
        `LaneenCheckoutEscrow smart contract is not deployed on ${chain.name} yet. Deploy it in Admin → Smart Contract or set NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS.`,
        503,
        "ESCROW_CONTRACT_UNCONFIGURED"
      );
    }

    const cngnAddress =
      resolveTokenAddress(chain.chainId, "CNGN") ?? web3Config.tokens.CNGN;

    if (!cngnAddress) {
      throw new PaymentError(
        `cNGN ERC-20 token address is not configured for ${chain.name}. Configure NEXT_PUBLIC_CNGN_CONTRACT_ADDRESS in .env.local or Admin → Smart Contract.`,
        400,
        "CNGN_TOKEN_UNCONFIGURED"
      );
    }

    const rates = await getLiveFxRates();
    const quote = quoteOnChainAmount({
      amountNgn: input.amountNgn,
      asset: "CNGN",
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
        tokenStandard: "ERC20",
        asset: "CNGN",
        tokenAddress: cngnAddress,
        amountUnits: quote.amountUnits,
        amountDisplay: quote.amountDisplay,
        decimals: quote.decimals,
        orderIdHash,
        explorerUrl: chain.explorerUrl,
      },
      raw: {
        quote,
        chainId: chain.chainId,
        chainName: chain.name,
        contractAddress,
        tokenAddress: cngnAddress,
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

    if (
      !txHash ||
      !chainId ||
      !contractAddress ||
      !expectedAmountUnits ||
      !expectedTokenAddress
    ) {
      return {
        provider: this.providerId,
        reference: input.reference,
        status: "PROCESSING",
        verified: false,
        amountNgn: input.expectedAmountNgn,
        settledAmount: "0",
        currency: "CNGN",
        failureReason:
          "Awaiting signed cNGN transaction hash on LaneenCheckoutEscrow.",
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
        currency: "CNGN",
        web3: { ...input.web3, onChainTxHash: txHash },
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
        currency: "CNGN",
        web3: { ...input.web3, onChainTxHash: txHash },
        failureReason: check.failureReason || "cNGN smart contract verification failed.",
      };
    }

    return {
      provider: this.providerId,
      reference: input.reference,
      status: "SUCCEEDED",
      verified: true,
      amountNgn: input.expectedAmountNgn,
      settledAmount: check.amountPaid ?? expectedAmountUnits,
      currency: "CNGN",
      providerReference: txHash,
      channel: "cNGN · Smart Contract Escrow",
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
