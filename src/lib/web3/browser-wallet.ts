"use client";

import {
  createPublicClient,
  createWalletClient,
  custom,
  formatUnits,
  zeroAddress,
  type EIP1193Provider,
} from "viem";
import {
  LANEEN_ESCROW_ABI,
  LANEEN_ESCROW_BYTECODE,
} from "@/lib/web3/compiled/laneen-checkout-escrow";
import { getChainProfile, type EvmChainProfile } from "@/lib/web3/chain-config";
import { ERC20_MINIMAL_ABI } from "@/lib/web3/escrow-service";

declare global {
  interface Window {
    ethereum?: EIP1193Provider & {
      isMetaMask?: boolean;
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
  }
}

export function hasInjectedWallet(): boolean {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export async function connectInjectedWallet(): Promise<{
  address: `0x${string}`;
  chainId: number;
}> {
  if (!window.ethereum) {
    throw new Error(
      "No EVM wallet detected. Install MetaMask, Coinbase Wallet, or Rabby (or open in your wallet's mobile dApp browser)."
    );
  }

  const walletClient = createWalletClient({
    transport: custom(window.ethereum),
  });
  const addresses = await walletClient.requestAddresses();
  const address = addresses[0];
  if (!address) {
    throw new Error("Wallet connection rejected or returned no address.");
  }

  const chainIdHex = (await window.ethereum.request({
    method: "eth_chainId",
  })) as string;

  return {
    address,
    chainId: parseInt(chainIdHex, 16),
  };
}

export async function ensureWalletChain(
  targetChainId: number,
  customRpcUrl?: string
): Promise<EvmChainProfile> {
  if (!window.ethereum) {
    throw new Error("No Web3 wallet provider available.");
  }

  const profile = getChainProfile(targetChainId);
  const currentHex = (await window.ethereum.request({
    method: "eth_chainId",
  })) as string;
  if (parseInt(currentHex, 16) === profile.chainId) {
    return profile;
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: profile.chainIdHex }],
    });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: number }).code
        : undefined;
    if (code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: profile.chainIdHex,
            chainName: profile.name,
            nativeCurrency: {
              name: profile.nativeSymbol,
              symbol: profile.nativeSymbol,
              decimals: profile.nativeDecimals,
            },
            rpcUrls: [customRpcUrl || profile.defaultRpcUrl],
            ...(profile.explorerUrl
              ? { blockExplorerUrls: [profile.explorerUrl] }
              : {}),
          },
        ],
      });
    } else {
      throw err;
    }
  }

  return profile;
}

export async function readWalletAssetBalance(params: {
  address: `0x${string}`;
  asset: "ETH" | "USDC" | "USDT" | "CNGN";
  tokenAddress?: string | null;
  decimals: number;
}): Promise<{ raw: string; formatted: string }> {
  if (!window.ethereum) {
    return { raw: "0", formatted: "0" };
  }

  const publicClient = createPublicClient({
    transport: custom(window.ethereum),
  });

  if (params.asset === "ETH") {
    const bal = await publicClient.getBalance({ address: params.address });
    return {
      raw: bal.toString(),
      formatted: Number(formatUnits(bal, 18)).toFixed(5),
    };
  }

  if (!params.tokenAddress || params.tokenAddress === zeroAddress) {
    return { raw: "0", formatted: "0" };
  }

  const bal = (await publicClient.readContract({
    address: params.tokenAddress as `0x${string}`,
    abi: ERC20_MINIMAL_ABI,
    functionName: "balanceOf",
    args: [params.address],
  })) as bigint;

  return {
    raw: bal.toString(),
    formatted: Number(formatUnits(bal, params.decimals)).toLocaleString(
      "en-NG",
      { maximumFractionDigits: 2 }
    ),
  };
}

export async function executeEscrowCheckoutPayment(params: {
  account: `0x${string}`;
  chainId: number;
  rpcUrl?: string;
  contractAddress: `0x${string}`;
  asset: "ETH" | "USDC" | "USDT" | "CNGN";
  tokenAddress?: `0x${string}`;
  amountUnits: string;
  expectedNgnAmount: number;
  orderReference: string;
  onStatus?: (msg: string) => void;
}): Promise<{ txHash: `0x${string}`; account: `0x${string}` }> {
  if (!window.ethereum) {
    throw new Error("No Web3 wallet connected.");
  }

  params.onStatus?.("Switching wallet network...");
  await ensureWalletChain(params.chainId, params.rpcUrl);

  const walletClient = createWalletClient({
    account: params.account,
    transport: custom(window.ethereum),
  });
  const publicClient = createPublicClient({
    transport: custom(window.ethereum),
  });

  const amountBigInt = BigInt(params.amountUnits);
  const expectedNgnBigInt = BigInt(Math.round(params.expectedNgnAmount));

  if (params.asset === "ETH") {
    params.onStatus?.("Confirm native payment in your wallet...");
    const txHash = await walletClient.writeContract({
      address: params.contractAddress,
      abi: LANEEN_ESCROW_ABI,
      functionName: "payOrderNative",
      args: [params.orderReference, expectedNgnBigInt],
      value: amountBigInt,
      account: params.account,
      chain: null,
    });

    params.onStatus?.("Waiting for on-chain block confirmation...");
    await publicClient.waitForTransactionReceipt({ hash: txHash });
    return { txHash, account: params.account };
  }

  if (!params.tokenAddress || params.tokenAddress === zeroAddress) {
    throw new Error(`${params.asset} token address is missing.`);
  }

  params.onStatus?.(`Checking ${params.asset} allowance...`);
  const allowance = (await publicClient.readContract({
    address: params.tokenAddress,
    abi: ERC20_MINIMAL_ABI,
    functionName: "allowance",
    args: [params.account, params.contractAddress],
  })) as bigint;

  if (allowance < amountBigInt) {
    params.onStatus?.(
      `Step 1/2: Approve ${params.asset} spend for LANEEN Escrow Contract...`
    );
    const approveHash = await walletClient.writeContract({
      address: params.tokenAddress,
      abi: ERC20_MINIMAL_ABI,
      functionName: "approve",
      args: [params.contractAddress, amountBigInt],
      account: params.account,
      chain: null,
    });
    params.onStatus?.("Waiting for token approval confirmation...");
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
  }

  params.onStatus?.(
    `Confirm ${params.asset} escrow settlement in your wallet...`
  );
  const txHash = await walletClient.writeContract({
    address: params.contractAddress,
    abi: LANEEN_ESCROW_ABI,
    functionName: "payOrderToken",
    args: [
      params.orderReference,
      params.tokenAddress,
      amountBigInt,
      expectedNgnBigInt,
    ],
    account: params.account,
    chain: null,
  });

  params.onStatus?.("Waiting for smart contract block confirmation...");
  await publicClient.waitForTransactionReceipt({ hash: txHash });

  return { txHash, account: params.account };
}

export async function deployEscrowContractFromWallet(params: {
  chainId: number;
  rpcUrl?: string;
  treasury: `0x${string}`;
  escrowMode: boolean;
  initialTokens: `0x${string}`[];
  onStatus?: (msg: string) => void;
}): Promise<{ txHash: `0x${string}`; contractAddress: `0x${string}`; deployer: `0x${string}` }> {
  if (!window.ethereum) {
    throw new Error("Connect MetaMask or a browser EVM wallet first.");
  }

  params.onStatus?.("Connecting wallet...");
  const { address } = await connectInjectedWallet();
  params.onStatus?.("Verifying selected network...");
  await ensureWalletChain(params.chainId, params.rpcUrl);

  const walletClient = createWalletClient({
    account: address,
    transport: custom(window.ethereum),
  });
  const publicClient = createPublicClient({
    transport: custom(window.ethereum),
  });

  params.onStatus?.("Sign deployment transaction for LaneenCheckoutEscrow...");
  const txHash = await walletClient.deployContract({
    abi: LANEEN_ESCROW_ABI,
    bytecode: LANEEN_ESCROW_BYTECODE,
    args: [params.treasury, params.escrowMode, params.initialTokens],
    account: address,
    chain: null,
  });

  params.onStatus?.("Mining smart contract deployment...");
  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (!receipt.contractAddress) {
    throw new Error("Deployment mined without a contract address.");
  }

  return {
    txHash,
    contractAddress: receipt.contractAddress,
    deployer: address,
  };
}

export async function runOwnerEscrowAction(params: {
  chainId: number;
  contractAddress: `0x${string}`;
  action: "releaseEscrow" | "refundOrder" | "setTokenAllowlist" | "setEscrowMode" | "setPaused";
  args: unknown[];
}): Promise<`0x${string}`> {
  if (!window.ethereum) {
    throw new Error("Connect your owner MetaMask wallet first.");
  }
  const { address } = await connectInjectedWallet();
  await ensureWalletChain(params.chainId);

  const walletClient = createWalletClient({
    account: address,
    transport: custom(window.ethereum),
  });
  const publicClient = createPublicClient({
    transport: custom(window.ethereum),
  });

  const txHash = await walletClient.writeContract({
    address: params.contractAddress,
    abi: LANEEN_ESCROW_ABI,
    functionName: params.action,
    args: params.args as never,
    account: address,
    chain: null,
  });
  await publicClient.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}

