import { readLocalStore } from "@/lib/local-store";
import {
  EVM_CHAIN_PROFILES,
  getChainProfile,
  getDefaultChainId,
  resolveEscrowContractAddress,
  resolveRpcUrl,
  resolveTokenAddress,
} from "@/lib/web3/chain-config";

export interface ResolvedWeb3RuntimeConfig {
  chainId: number;
  chainName: string;
  chainIdHex: string;
  rpcUrl: string;
  explorerUrl: string;
  escrowAddress: `0x${string}` | null;
  tokens: {
    CNGN: `0x${string}` | null;
    USDC: `0x${string}` | null;
    USDT: `0x${string}` | null;
  };
  supportedChains: Array<{
    chainId: number;
    chainIdHex: string;
    name: string;
    isTestnet: boolean;
    nativeSymbol: string;
    explorerUrl: string;
    rpcUrl: string;
    escrowAddress: `0x${string}` | null;
    tokens: {
      CNGN: `0x${string}` | null;
      USDC: `0x${string}` | null;
      USDT: `0x${string}` | null;
    };
  }>;
}

export async function getResolvedWeb3Config(
  preferredChainId?: number
): Promise<ResolvedWeb3RuntimeConfig> {
  let storedChainId: number | undefined;
  let storedEscrow: string | undefined;
  let storedCngn: string | undefined;
  let storedUsdc: string | undefined;
  let storedUsdt: string | undefined;

  try {
    const store = await readLocalStore();
    storedChainId = store.web3Config?.chainId;
    storedEscrow = store.web3Config?.escrowAddress;
    storedCngn = store.web3Config?.cngnAddress;
    storedUsdc = store.web3Config?.usdcAddress;
    storedUsdt = store.web3Config?.usdtAddress;
  } catch {
    // fallback to env only
  }

  const activeChainId =
    preferredChainId && EVM_CHAIN_PROFILES[preferredChainId]
      ? preferredChainId
      : storedChainId && EVM_CHAIN_PROFILES[storedChainId]
        ? storedChainId
        : getDefaultChainId();

  const profile = getChainProfile(activeChainId);
  const escrowAddress = resolveEscrowContractAddress(
    activeChainId,
    activeChainId === (storedChainId ?? activeChainId) ? storedEscrow : undefined
  );

  const supportedChains = Object.values(EVM_CHAIN_PROFILES).map((c) => ({
    chainId: c.chainId,
    chainIdHex: c.chainIdHex,
    name: c.name,
    isTestnet: c.isTestnet,
    nativeSymbol: c.nativeSymbol,
    explorerUrl: c.explorerUrl,
    rpcUrl: resolveRpcUrl(c.chainId),
    escrowAddress: resolveEscrowContractAddress(
      c.chainId,
      c.chainId === storedChainId ? storedEscrow : undefined
    ),
    tokens: {
      CNGN: resolveTokenAddress(
        c.chainId,
        "CNGN",
        c.chainId === storedChainId ? storedCngn : undefined
      ),
      USDC: resolveTokenAddress(
        c.chainId,
        "USDC",
        c.chainId === storedChainId ? storedUsdc : undefined
      ),
      USDT: resolveTokenAddress(
        c.chainId,
        "USDT",
        c.chainId === storedChainId ? storedUsdt : undefined
      ),
    },
  }));

  return {
    chainId: profile.chainId,
    chainName: profile.name,
    chainIdHex: profile.chainIdHex,
    rpcUrl: resolveRpcUrl(profile.chainId),
    explorerUrl: profile.explorerUrl,
    escrowAddress,
    tokens: {
      CNGN: resolveTokenAddress(profile.chainId, "CNGN", storedCngn),
      USDC: resolveTokenAddress(profile.chainId, "USDC", storedUsdc),
      USDT: resolveTokenAddress(profile.chainId, "USDT", storedUsdt),
    },
    supportedChains,
  };
}

