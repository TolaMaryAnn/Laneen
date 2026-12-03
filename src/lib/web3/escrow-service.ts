import {
  createPublicClient,
  decodeEventLog,
  http,
  keccak256,
  toBytes,
  zeroAddress,
  type Log,
} from "viem";
import { LANEEN_ESCROW_ABI } from "@/lib/web3/compiled/laneen-checkout-escrow";
import {
  getChainProfile,
  isValidEvmAddress,
  resolveEscrowContractAddress,
  resolveRpcUrl,
  resolveTokenAddress,
} from "@/lib/web3/chain-config";

export const ERC20_MINIMAL_ABI = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
] as const;

export function computeOrderIdHash(orderReference: string): `0x${string}` {
  return keccak256(toBytes(orderReference));
}

export interface DecodedOrderPaidMatch {
  matched: boolean;
  reason?: string;
  payer?: string;
  token?: string;
  amountPaid?: string;
  expectedNgnAmount?: string;
  orderIdHash?: string;
  orderReference?: string;
}

/**
 * Pure log verifier for `LaneenCheckoutEscrow.OrderPaid`.
 * Validates contract address emitter, orderIdHash, token address, and minimum amounts.
 */
export function extractAndValidateOrderPaidFromLogs(params: {
  logs: Array<{
    address: string;
    data: `0x${string}`;
    topics: [`0x${string}`, ...`0x${string}`[]] | [];
  }>;
  expectedContractAddress: string;
  expectedReference: string;
  expectedTokenAddress?: string | null;
  expectedMinAmountUnits: string;
  expectedMinNgnAmount: number;
}): DecodedOrderPaidMatch {
  const targetContract = params.expectedContractAddress.toLowerCase();
  const expectedOrderHash = computeOrderIdHash(
    params.expectedReference
  ).toLowerCase();
  const expectedToken = (
    params.expectedTokenAddress || zeroAddress
  ).toLowerCase();
  const minUnits = BigInt(params.expectedMinAmountUnits);
  const minNgn = BigInt(Math.round(params.expectedMinNgnAmount));

  const contractLogs = params.logs.filter(
    (log) => log.address.toLowerCase() === targetContract
  );

  if (contractLogs.length === 0) {
    return {
      matched: false,
      reason: "Transaction did not emit any logs from the expected LANEEN escrow contract.",
    };
  }

  for (const log of contractLogs) {
    if (log.topics.length === 0) continue;
    try {
      const decoded = decodeEventLog({
        abi: LANEEN_ESCROW_ABI,
        data: log.data,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
      });

      if (decoded.eventName !== "OrderPaid") continue;

      const args = decoded.args as unknown as {
        orderIdHash: `0x${string}`;
        payer: `0x${string}`;
        token: `0x${string}`;
        amountPaid: bigint;
        expectedNgnAmount: bigint;
        timestamp: bigint;
        orderReference: string;
      };

      if (args.orderIdHash.toLowerCase() !== expectedOrderHash) {
        continue;
      }

      if (args.token.toLowerCase() !== expectedToken) {
        return {
          matched: false,
          reason: `Token mismatch on-chain: expected ${expectedToken}, got ${args.token}.`,
        };
      }

      if (args.amountPaid < minUnits) {
        return {
          matched: false,
          reason: `On-chain payment amount (${args.amountPaid.toString()}) is less than quoted order requirement (${minUnits.toString()}).`,
        };
      }

      if (args.expectedNgnAmount < minNgn) {
        return {
          matched: false,
          reason: "On-chain NGN order valuation mismatch.",
        };
      }

      return {
        matched: true,
        payer: args.payer,
        token: args.token,
        amountPaid: args.amountPaid.toString(),
        expectedNgnAmount: args.expectedNgnAmount.toString(),
        orderIdHash: args.orderIdHash,
        orderReference: args.orderReference,
      };
    } catch {
      // ignore non-matching events on the same contract
    }
  }

  return {
    matched: false,
    reason: "OrderPaid event matching this order reference was not found in transaction receipt.",
  };
}

export interface OnChainVerificationResult {
  verified: boolean;
  status: "SUCCEEDED" | "PROCESSING" | "FAILED";
  confirmations: number;
  blockNumber?: string;
  payer?: string;
  token?: string;
  amountPaid?: string;
  failureReason?: string;
}

export async function verifyEscrowTransactionOnChain(params: {
  chainId: number;
  contractAddress: string;
  txHash: string;
  expectedReference: string;
  expectedTokenAddress?: string | null;
  expectedMinAmountUnits: string;
  expectedMinNgnAmount: number;
  rpcUrlOverride?: string;
}): Promise<OnChainVerificationResult> {
  if (!/^0x[a-fA-F0-9]{64}$/.test(params.txHash.trim())) {
    return {
      verified: false,
      status: "FAILED",
      confirmations: 0,
      failureReason: "Invalid EVM transaction hash format.",
    };
  }

  if (!isValidEvmAddress(params.contractAddress)) {
    return {
      verified: false,
      status: "FAILED",
      confirmations: 0,
      failureReason: "Invalid LANEEN escrow contract address.",
    };
  }

  const profile = getChainProfile(params.chainId);
  const rpcUrl = params.rpcUrlOverride?.trim() || resolveRpcUrl(params.chainId);
  const client = createPublicClient({ transport: http(rpcUrl) });
  const hash = params.txHash.trim() as `0x${string}`;

  let receipt;
  try {
    receipt = await client.getTransactionReceipt({ hash });
  } catch {
    // Transaction may still be in mempool waiting to be mined
    try {
      const tx = await client.getTransaction({ hash });
      if (tx) {
        return {
          verified: false,
          status: "PROCESSING",
          confirmations: 0,
          failureReason: "Transaction is pending inclusion in a block.",
        };
      }
    } catch {
      // fall through
    }
    return {
      verified: false,
      status: "PROCESSING",
      confirmations: 0,
      failureReason: `Transaction receipt not yet available on ${profile.name}. Retry verification shortly.`,
    };
  }

  if (receipt.status !== "success") {
    return {
      verified: false,
      status: "FAILED",
      confirmations: 0,
      blockNumber: receipt.blockNumber.toString(),
      failureReason: "Smart contract transaction reverted on-chain.",
    };
  }

  const latestBlock = await client.getBlockNumber();
  const confirmations = Math.max(
    1,
    Number(latestBlock - receipt.blockNumber) + 1
  );

  if (confirmations < profile.requiredConfirmations) {
    return {
      verified: false,
      status: "PROCESSING",
      confirmations,
      blockNumber: receipt.blockNumber.toString(),
      failureReason: `Waiting for confirmations (${confirmations}/${profile.requiredConfirmations}).`,
    };
  }

  const match = extractAndValidateOrderPaidFromLogs({
    logs: receipt.logs.map((l: Log) => ({
      address: l.address,
      data: l.data,
      topics: l.topics,
    })),
    expectedContractAddress: params.contractAddress,
    expectedReference: params.expectedReference,
    expectedTokenAddress: params.expectedTokenAddress,
    expectedMinAmountUnits: params.expectedMinAmountUnits,
    expectedMinNgnAmount: params.expectedMinNgnAmount,
  });

  if (!match.matched) {
    return {
      verified: false,
      status: "FAILED",
      confirmations,
      blockNumber: receipt.blockNumber.toString(),
      failureReason: match.reason,
    };
  }

  return {
    verified: true,
    status: "SUCCEEDED",
    confirmations,
    blockNumber: receipt.blockNumber.toString(),
    payer: match.payer,
    token: match.token,
    amountPaid: match.amountPaid,
  };
}

export async function readEscrowContractStatus(params: {
  chainId: number;
  contractAddress?: string | null;
  cngnOverride?: string | null;
  usdcOverride?: string | null;
  usdtOverride?: string | null;
}) {
  const contractAddress = resolveEscrowContractAddress(
    params.chainId,
    params.contractAddress
  );
  const profile = getChainProfile(params.chainId);

  if (!contractAddress) {
    return {
      deployed: false,
      chainId: profile.chainId,
      chainName: profile.name,
      explorerUrl: profile.explorerUrl,
      contractAddress: null,
    };
  }

  const rpcUrl = resolveRpcUrl(profile.chainId);
  const client = createPublicClient({ transport: http(rpcUrl) });
  const cngnAddr = resolveTokenAddress(profile.chainId, "CNGN", params.cngnOverride);
  const usdcAddr = resolveTokenAddress(profile.chainId, "USDC", params.usdcOverride);
  const usdtAddr = resolveTokenAddress(profile.chainId, "USDT", params.usdtOverride);

  try {
    const [owner, treasury, escrowMode, paused, totalOrdersSettled] =
      await Promise.all([
        client.readContract({
          address: contractAddress,
          abi: LANEEN_ESCROW_ABI,
          functionName: "owner",
        }),
        client.readContract({
          address: contractAddress,
          abi: LANEEN_ESCROW_ABI,
          functionName: "treasury",
        }),
        client.readContract({
          address: contractAddress,
          abi: LANEEN_ESCROW_ABI,
          functionName: "escrowMode",
        }),
        client.readContract({
          address: contractAddress,
          abi: LANEEN_ESCROW_ABI,
          functionName: "paused",
        }),
        client.readContract({
          address: contractAddress,
          abi: LANEEN_ESCROW_ABI,
          functionName: "totalOrdersSettled",
        }),
      ]);

    const allowlistChecks = await Promise.all([
      cngnAddr
        ? client
          .readContract({
            address: contractAddress,
            abi: LANEEN_ESCROW_ABI,
            functionName: "allowlistedTokens",
            args: [cngnAddr],
          })
          .catch(() => false)
        : Promise.resolve(false),
      usdcAddr
        ? client
          .readContract({
            address: contractAddress,
            abi: LANEEN_ESCROW_ABI,
            functionName: "allowlistedTokens",
            args: [usdcAddr],
          })
          .catch(() => false)
        : Promise.resolve(false),
      usdtAddr
        ? client
          .readContract({
            address: contractAddress,
            abi: LANEEN_ESCROW_ABI,
            functionName: "allowlistedTokens",
            args: [usdtAddr],
          })
          .catch(() => false)
        : Promise.resolve(false),
    ]);

    return {
      deployed: true,
      reachable: true,
      chainId: profile.chainId,
      chainName: profile.name,
      explorerUrl: profile.explorerUrl,
      contractAddress,
      owner: String(owner),
      treasury: String(treasury),
      escrowMode: Boolean(escrowMode),
      paused: Boolean(paused),
      totalOrdersSettled: Number(totalOrdersSettled),
      tokens: {
        CNGN: { address: cngnAddr, allowlisted: Boolean(allowlistChecks[0]) },
        USDC: { address: usdcAddr, allowlisted: Boolean(allowlistChecks[1]) },
        USDT: { address: usdtAddr, allowlisted: Boolean(allowlistChecks[2]) },
      },
    };
  } catch (err) {
    return {
      deployed: true,
      reachable: false,
      chainId: profile.chainId,
      chainName: profile.name,
      explorerUrl: profile.explorerUrl,
      contractAddress,
      error:
        err instanceof Error
          ? err.message
          : "Unable to read contract state from RPC.",
    };
  }
}

