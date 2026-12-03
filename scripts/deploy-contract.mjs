import { createPublicClient, createWalletClient, http, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import fs from "fs/promises";
import path from "path";

async function main() {
  const artifactPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "web3",
    "compiled",
    "LaneenCheckoutEscrow.json"
  );
  const artifactRaw = await fs.readFile(artifactPath, "utf8");
  const artifact = JSON.parse(artifactRaw);

  const rpcUrl = process.env.WEB3_RPC_URL?.trim();
  const rawPrivateKey = process.env.DEPLOYER_PRIVATE_KEY?.trim();
  const treasury =
    process.env.WEB3_TREASURY_WALLET?.trim() ||
    process.env.NEXT_PUBLIC_WEB3_TREASURY_WALLET?.trim();
  const escrowMode = process.env.ESCROW_MODE === "true";
  const initialTokens = (process.env.ALLOWLISTED_TOKENS || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^0x[a-fA-F0-9]{40}$/.test(s));

  if (!rpcUrl || !rawPrivateKey) {
    console.error(
      "Set WEB3_RPC_URL and DEPLOYER_PRIVATE_KEY in your environment before running deploy."
    );
    process.exit(1);
  }

  const pk = rawPrivateKey.startsWith("0x") ? rawPrivateKey : `0x${rawPrivateKey}`;
  const account = privateKeyToAccount(pk);
  const resolvedTreasury =
    treasury && /^0x[a-fA-F0-9]{40}$/.test(treasury) ? treasury : account.address;

  const transport = http(rpcUrl);
  const publicClient = createPublicClient({ transport });
  const chainId = await publicClient.getChainId();
  const balance = await publicClient.getBalance({ address: account.address });

  console.log(`Deploying LaneenCheckoutEscrow...`);
  console.log(`  Chain ID: ${chainId}`);
  console.log(`  Deployer: ${account.address} (balance: ${Number(balance) / 1e18} ETH)`);
  console.log(`  Treasury: ${resolvedTreasury}`);
  console.log(`  Escrow mode: ${escrowMode}`);
  console.log(`  Allowlisted ERC-20 tokens: ${initialTokens.join(", ") || "(none — set allowlist later or pass ALLOWLISTED_TOKENS)"}`);

  if (balance < parseEther("0.0005")) {
    console.warn("Warning: Low deployer native gas balance.");
  }

  const walletClient = createWalletClient({
    account,
    transport,
  });

  const hash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    args: [resolvedTreasury, escrowMode, initialTokens],
    chain: null,
  });

  console.log(`Deployment tx submitted: ${hash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`\nLaneenCheckoutEscrow deployed at: ${receipt.contractAddress}`);
  console.log(`Set in .env.local:\n  NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS=${receipt.contractAddress}\n  WEB3_CHAIN_ID=${chainId}\n  WEB3_RPC_URL=${rpcUrl}`);
}

main().catch((err) => {
  console.error("Deployment failed:", err);
  process.exit(1);
});

