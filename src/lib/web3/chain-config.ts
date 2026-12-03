export interface EvmChainProfile {
  chainId: number;
  chainIdHex: string;
  key: string;
  name: string;
  isTestnet: boolean;
  nativeSymbol: string;
  nativeDecimals: number;
  defaultRpcUrl: string;
  explorerUrl: string;
  requiredConfirmations: number;
  defaultTokens: {
    USDC?: `0x${string}`;
    USDT?: `0x${string}`;
    CNGN?: `0x${string}`;
  };
}

export const EVM_CHAIN_PROFILES: Record<number, EvmChainProfile> = {
  8453: {
    chainId: 8453,
    chainIdHex: "0x2105",
    key: "base",
    name: "Base Mainnet",
    isTestnet: false,
    nativeSymbol: "ETH",
    nativeDecimals: 18,
    defaultRpcUrl: "https://mainnet.base.org",
    explorerUrl: "https://basescan.org",
    requiredConfirmations: 1,
    defaultTokens: {
      USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    },
  },
  137: {
    chainId: 137,
    chainIdHex: "0x89",
    key: "polygon",
    name: "Polygon PoS",
    isTestnet: false,
    nativeSymbol: "POL",
    nativeDecimals: 18,
    defaultRpcUrl: "https://polygon-rpc.com",
    explorerUrl: "https://polygonscan.com",
    requiredConfirmations: 2,
    defaultTokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
  },
  1: {
    chainId: 1,
    chainIdHex: "0x1",
    key: "ethereum",
    name: "Ethereum Mainnet",
    isTestnet: false,
    nativeSymbol: "ETH",
    nativeDecimals: 18,
    defaultRpcUrl: "https://cloudflare-eth.com",
    explorerUrl: "https://etherscan.io",
    requiredConfirmations: 1,
    defaultTokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
  },
  56: {
    chainId: 56,
    chainIdHex: "0x38",
    key: "bsc",
    name: "BNB Smart Chain",
    isTestnet: false,
    nativeSymbol: "BNB",
    nativeDecimals: 18,
    defaultRpcUrl: "https://bsc-dataseed.binance.org",
    explorerUrl: "https://bscscan.com",
    requiredConfirmations: 2,
    defaultTokens: {
      USDC: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
      USDT: "0x55d398326f99059fF775485246999027B3197955",
    },
  },
  84532: {
    chainId: 84532,
    chainIdHex: "0x14a34",
    key: "base-sepolia",
    name: "Base Sepolia Testnet",
    isTestnet: true,
    nativeSymbol: "ETH",
    nativeDecimals: 18,
    defaultRpcUrl: "https://sepolia.base.org",
    explorerUrl: "https://sepolia.basescan.org",
    requiredConfirmations: 1,
    defaultTokens: {
      USDC: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    },
  },
  11155111: {
    chainId: 11155111,
    chainIdHex: "0xaa36a7",
    key: "sepolia",
    name: "Ethereum Sepolia",
    isTestnet: true,
    nativeSymbol: "ETH",
    nativeDecimals: 18,
    defaultRpcUrl: "https://rpc.sepolia.org",
    explorerUrl: "https://sepolia.etherscan.io",
    requiredConfirmations: 1,
    defaultTokens: {},
  },
  31337: {
    chainId: 31337,
    chainIdHex: "0x7a69",
    key: "localhost",
    name: "Local EVM Node (Anvil / Hardhat)",
    isTestnet: true,
    nativeSymbol: "ETH",
    nativeDecimals: 18,
    defaultRpcUrl: "http://127.0.0.1:8545",
    explorerUrl: "",
    requiredConfirmations: 1,
    defaultTokens: {},
  },
};

export function isValidEvmAddress(val: string | undefined | null): val is `0x${string}` {
  return Boolean(val && /^0x[a-fA-F0-9]{40}$/.test(val.trim()));
}

export function getDefaultChainId(): number {
  const raw =
    process.env.WEB3_CHAIN_ID?.trim() ||
    process.env.NEXT_PUBLIC_WEB3_CHAIN_ID?.trim() ||
    "8453";
  const parsed = Number(raw);
  return EVM_CHAIN_PROFILES[parsed] ? parsed : 8453;
}

export function getChainProfile(chainId?: number): EvmChainProfile {
  const id = chainId ?? getDefaultChainId();
  return EVM_CHAIN_PROFILES[id] ?? EVM_CHAIN_PROFILES[8453];
}

export function resolveRpcUrl(chainId: number): string {
  const chainSpecific =
    process.env[`WEB3_RPC_URL_${chainId}`]?.trim() ||
    process.env[`NEXT_PUBLIC_WEB3_RPC_URL_${chainId}`]?.trim();
  if (chainSpecific) return chainSpecific;

  const globalRpc =
    process.env.WEB3_RPC_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEB3_RPC_URL?.trim();
  if (globalRpc && chainId === getDefaultChainId()) return globalRpc;

  return getChainProfile(chainId).defaultRpcUrl;
}

export function resolveEscrowContractAddress(
  chainId: number,
  overrideAddress?: string | null
): `0x${string}` | null {
  if (isValidEvmAddress(overrideAddress)) {
    return overrideAddress.trim() as `0x${string}`;
  }
  const chainSpecific =
    process.env[`LANEEN_ESCROW_ADDRESS_${chainId}`]?.trim() ||
    process.env[`NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS_${chainId}`]?.trim();
  if (isValidEvmAddress(chainSpecific)) {
    return chainSpecific.trim() as `0x${string}`;
  }

  const globalAddr =
    process.env.LANEEN_ESCROW_ADDRESS?.trim() ||
    process.env.NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS?.trim();
  return isValidEvmAddress(globalAddr) ? (globalAddr.trim() as `0x${string}`) : null;
}

export function resolveTokenAddress(
  chainId: number,
  asset: "CNGN" | "USDC" | "USDT",
  overrideAddress?: string | null
): `0x${string}` | null {
  if (isValidEvmAddress(overrideAddress)) {
    return overrideAddress.trim() as `0x${string}`;
  }
  const envKey = `${asset}_CONTRACT_ADDRESS`;
  const val =
    process.env[`${envKey}_${chainId}`]?.trim() ||
    process.env[`NEXT_PUBLIC_${envKey}_${chainId}`]?.trim() ||
    process.env[envKey]?.trim() ||
    process.env[`NEXT_PUBLIC_${envKey}`]?.trim() ||
    (asset === "CNGN"
      ? process.env.CNGN_CONTRACT_ADDRESS?.trim() ||
      process.env.NEXT_PUBLIC_CNGN_CONTRACT_ADDRESS?.trim()
      : undefined);

  if (isValidEvmAddress(val)) {
    return val.trim() as `0x${string}`;
  }
  return getChainProfile(chainId).defaultTokens[asset] ?? null;
}

