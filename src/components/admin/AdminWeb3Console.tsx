"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Coins, ExternalLink, Lock, ShieldCheck, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  connectInjectedWallet,
  deployEscrowContractFromWallet,
  runOwnerEscrowAction,
} from "@/lib/web3/browser-wallet";
import { keccak256, toBytes } from "viem";

interface ChainInfo {
  chainId: number;
  name: string;
  isTestnet: boolean;
  explorerUrl: string;
  rpcUrl: string;
  escrowAddress: string | null;
  tokens: {
    CNGN: string | null;
    USDC: string | null;
    USDT: string | null;
  };
}

interface ContractStatusPayload {
  deployed: boolean;
  reachable?: boolean;
  chainId: number;
  chainName: string;
  explorerUrl: string;
  contractAddress: string | null;
  owner?: string;
  treasury?: string;
  escrowMode?: boolean;
  paused?: boolean;
  totalOrdersSettled?: number;
  tokens?: {
    CNGN: { address: string | null; allowlisted: boolean };
    USDC: { address: string | null; allowlisted: boolean };
    USDT: { address: string | null; allowlisted: boolean };
  };
  error?: string;
}

export function AdminWeb3Console({
  onNotify,
}: {
  onNotify: (msg: { type: "ok" | "err"; text: string }) => void;
}) {
  const [chains, setChains] = useState<ChainInfo[]>([]);
  const [selectedChainId, setSelectedChainId] = useState<number>(8453);
  const [status, setStatus] = useState<ContractStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [walletAddr, setWalletAddr] = useState<`0x${string}` | null>(null);
  const [treasuryInput, setTreasuryInput] = useState("");
  const [escrowModeInput, setEscrowModeInput] = useState(false);
  const [cngnInput, setCngnInput] = useState("");
  const [usdcInput, setUsdcInput] = useState("");
  const [usdtInput, setUsdtInput] = useState("");
  const [deploying, setDeploying] = useState(false);
  const [deployStep, setDeployStep] = useState("");

  const [actionOrderRef, setActionOrderRef] = useState("");
  const [runningOwnerTx, setRunningOwnerTx] = useState(false);

  const loadWeb3 = useCallback(async (chainId?: number) => {
    setLoading(true);
    try {
      const qs = chainId ? `?chainId=${chainId}` : "";
      const res = await fetch(`/api/admin/web3${qs}`);
      const data = await res.json();
      if (res.ok) {
        if (data.config?.supportedChains) setChains(data.config.supportedChains);
        if (!chainId && typeof data.config?.chainId === "number") {
          setSelectedChainId(data.config.chainId);
        }
        setStatus(data.contractStatus ?? null);
        setCngnInput(data.config?.tokens?.CNGN ?? "");
        setUsdcInput(data.config?.tokens?.USDC ?? "");
        setUsdtInput(data.config?.tokens?.USDT ?? "");
      }
    } catch {
      onNotify({ type: "err", text: "Failed to read smart contract status." });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadWeb3();
  }, [loadWeb3]);

  const handleChainChange = (nextChainId: number) => {
    setSelectedChainId(nextChainId);
    loadWeb3(nextChainId);
  };

  const handleConnect = async () => {
    try {
      const { address } = await connectInjectedWallet();
      setWalletAddr(address);
      if (!treasuryInput) setTreasuryInput(address);
      onNotify({ type: "ok", text: `Connected admin wallet: ${address}` });
    } catch (err) {
      onNotify({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to connect wallet.",
      });
    }
  };

  const handleDeploy = async (e: FormEvent) => {
    e.preventDefault();
    setDeploying(true);
    setDeployStep("Initializing MetaMask deployment...");
    try {
      const connected = walletAddr ?? (await connectInjectedWallet()).address;
      setWalletAddr(connected);

      const treasury = (treasuryInput.trim() || connected) as `0x${string}`;
      if (!/^0x[a-fA-F0-9]{40}$/.test(treasury)) {
        throw new Error("Enter a valid EVM treasury wallet address (0x...).");
      }

      const initialTokens = [cngnInput, usdcInput, usdtInput]
        .map((s) => s.trim())
        .filter((s): s is `0x${string}` => /^0x[a-fA-F0-9]{40}$/.test(s));

      const chainObj = chains.find((c) => c.chainId === selectedChainId);
      const { contractAddress, txHash } = await deployEscrowContractFromWallet({
        chainId: selectedChainId,
        rpcUrl: chainObj?.rpcUrl,
        treasury,
        escrowMode: escrowModeInput,
        initialTokens,
        onStatus: setDeployStep,
      });

      await fetch("/api/admin/web3", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chainId: selectedChainId,
          escrowAddress: contractAddress,
          treasuryAddress: treasury,
          cngnAddress: cngnInput.trim(),
          usdcAddress: usdcInput.trim(),
          usdtAddress: usdtInput.trim(),
        }),
      });

      onNotify({
        type: "ok",
        text: `Deployed LaneenCheckoutEscrow cleanly at ${contractAddress} (tx: ${txHash.slice(0, 12)}...).`,
      });
      await loadWeb3(selectedChainId);
    } catch (err) {
      onNotify({
        type: "err",
        text: err instanceof Error ? err.message : "Smart contract deployment failed.",
      });
    } finally {
      setDeploying(false);
      setDeployStep("");
    }
  };

  const handleSaveAddresses = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/web3", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chainId: selectedChainId,
          ...(status?.contractAddress ? { escrowAddress: status.contractAddress } : {}),
          ...(treasuryInput.trim() ? { treasuryAddress: treasuryInput.trim() } : {}),
          cngnAddress: cngnInput.trim(),
          usdcAddress: usdcInput.trim(),
          usdtAddress: usdtInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify({ type: "err", text: data.error ?? "Failed to save token config." });
        return;
      }
      onNotify({
        type: "ok",
        text: "Saved runtime Web3 chain & token configuration.",
      });
      await loadWeb3(selectedChainId);
    } catch {
      onNotify({ type: "err", text: "Error saving runtime Web3 configuration." });
    }
  };

  const handleAllowlistTokenOnChain = async (tokenAddress: string, allow: boolean) => {
    if (!status?.contractAddress) return;
    setRunningOwnerTx(true);
    try {
      const txHash = await runOwnerEscrowAction({
        chainId: selectedChainId,
        contractAddress: status.contractAddress as `0x${string}`,
        action: "setTokenAllowlist",
        args: [tokenAddress, allow],
      });
      onNotify({ type: "ok", text: `Allowlist updated on-chain: ${txHash}` });
      await loadWeb3(selectedChainId);
    } catch (err) {
      onNotify({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update allowlist.",
      });
    } finally {
      setRunningOwnerTx(false);
    }
  };

  const handleEscrowSettlementAction = async (mode: "releaseEscrow" | "refundOrder") => {
    if (!status?.contractAddress || !actionOrderRef.trim()) return;
    setRunningOwnerTx(true);
    try {
      const orderHash = keccak256(toBytes(actionOrderRef.trim()));
      const txHash = await runOwnerEscrowAction({
        chainId: selectedChainId,
        contractAddress: status.contractAddress as `0x${string}`,
        action: mode,
        args: [orderHash],
      });
      onNotify({
        type: "ok",
        text: `${mode === "releaseEscrow" ? "Escrow released" : "Order refunded"} on-chain: ${txHash}`,
      });
      setActionOrderRef("");
      await loadWeb3(selectedChainId);
    } catch (err) {
      onNotify({
        type: "err",
        text: err instanceof Error ? err.message : "Contract call reverted or rejected.",
      });
    } finally {
      setRunningOwnerTx(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-ink/12 pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
            Solidity 0.8.24 · EVM Settlement
          </p>
          <h2 className="mt-1 text-2xl font-medium text-ink">
            Smart Contract &amp; Web3 Studio
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedChainId}
            onChange={(e) => handleChainChange(Number(e.target.value))}
            aria-label="Target EVM Network"
            className="h-10 border border-ink/20 bg-ivory px-3 font-mono text-xs text-ink"
          >
            {chains.map((ch) => (
              <option key={ch.chainId} value={ch.chainId}>
                {ch.name} ({ch.chainId})
              </option>
            ))}
          </select>

          <Button type="button" variant="outline" size="sm" onClick={handleConnect}>
            <Wallet className="h-3.5 w-3.5" />
            <span>
              {walletAddr
                ? `${walletAddr.slice(0, 6)}...${walletAddr.slice(-4)}`
                : "Connect Owner Wallet"}
            </span>
          </Button>
        </div>
      </div>

      {/* Live Status Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 border border-ink/15 bg-sand/20 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-taupe">
              <ShieldCheck className="h-4 w-4" />
              <span>Contract Status ({status?.chainName ?? "Loading"})</span>
            </h3>
            {status?.deployed ? (
              <Badge tone={status.reachable ? "charcoal" : "sand"}>
                {status.reachable ? "Live On-Chain" : "Configured"}
              </Badge>
            ) : (
              <Badge tone="outline">Not Deployed</Badge>
            )}
          </div>

          {loading ? (
            <p className="text-xs text-charcoal">Querying blockchain RPC...</p>
          ) : status?.deployed ? (
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <p className="font-mono text-taupe uppercase">Contract Address</p>
                <p className="font-mono text-ink break-all">{status.contractAddress}</p>
              </div>
              {status.reachable ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-ink/10 pt-3">
                  <div>
                    <p className="font-mono text-taupe uppercase">Treasury</p>
                    <p className="font-mono text-ink break-all mt-0.5">
                      {status.treasury}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-taupe uppercase">Owner</p>
                    <p className="font-mono text-ink break-all mt-0.5">{status.owner}</p>
                  </div>
                  <div>
                    <p className="font-mono text-taupe uppercase">Settlement Mode</p>
                    <p className="font-medium text-ink mt-0.5">
                      {status.escrowMode ? "Escrow Hold" : "Instant Treasury Forward"}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-taupe uppercase">On-Chain Orders Paid</p>
                    <p className="font-mono font-semibold text-ink mt-0.5">
                      {status.totalOrdersSettled ?? 0}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-charcoal">
                  {status.error || "Unable to reach public RPC node for this chain."}
                </p>
              )}

              {status.tokens && (
                <div className="border-t border-ink/10 pt-3 space-y-2">
                  <p className="font-mono text-taupe uppercase">
                    ERC-20 Token Allowlist
                  </p>
                  {(["CNGN", "USDC", "USDT"] as const).map((sym) => {
                    const tok = status.tokens![sym];
                    return (
                      <div
                        key={sym}
                        className="flex flex-wrap items-center justify-between gap-2 border border-ink/12 bg-ivory px-3 py-2"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-semibold text-ink">
                            {sym}
                          </span>
                          <p className="font-mono text-[11px] text-charcoal break-all">
                            {tok.address || "Not configured"}
                          </p>
                        </div>
                        {tok.address && (
                          <div className="flex items-center gap-2">
                            <Badge tone={tok.allowlisted ? "charcoal" : "outline"}>
                              {tok.allowlisted ? "Allowlisted" : "Blocked"}
                            </Badge>
                            {!tok.allowlisted && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={runningOwnerTx}
                                onClick={() =>
                                  handleAllowlistTokenOnChain(tok.address!, true)
                                }
                              >
                                Allow
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {status.explorerUrl && status.contractAddress && (
                <a
                  href={`${status.explorerUrl}/address/${status.contractAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink underline underline-offset-4 hover:text-taupe pt-2"
                >
                  <span>View Contract on Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-charcoal">
              No escrow contract is registered for {status?.chainName} yet. Deploy{" "}
              <span className="font-mono">LaneenCheckoutEscrow</span> on the right
              using MetaMask, or run <span className="font-mono">npm run contract:deploy</span>{" "}
              from CLI.
            </p>
          )}
        </div>

        {/* Deploy Contract Panel */}
        <form
          onSubmit={handleDeploy}
          className="lg:col-span-6 border border-ink/15 bg-ivory p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-taupe">
              <Coins className="h-4 w-4" />
              <span>1-Click Deploy Escrow Contract</span>
            </h3>
            <Badge tone="sand">Solidity 0.8.24</Badge>
          </div>

          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase">
              Treasury Payout Address (defaults to connected wallet)
            </label>
            <input
              type="text"
              value={treasuryInput}
              onChange={(e) => setTreasuryInput(e.target.value)}
              placeholder="0x..."
              className="h-10 w-full border border-ink/20 bg-ivory px-3 font-mono text-base sm:text-xs text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase">
                cNGN Address
              </label>
              <input
                type="text"
                value={cngnInput}
                onChange={(e) => setCngnInput(e.target.value)}
                placeholder="0x... (optional)"
                className="h-10 w-full border border-ink/20 bg-ivory px-2.5 font-mono text-base sm:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase">
                USDC Address
              </label>
              <input
                type="text"
                value={usdcInput}
                onChange={(e) => setUsdcInput(e.target.value)}
                placeholder="0x..."
                className="h-10 w-full border border-ink/20 bg-ivory px-2.5 font-mono text-base sm:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase">
                USDT Address
              </label>
              <input
                type="text"
                value={usdtInput}
                onChange={(e) => setUsdtInput(e.target.value)}
                placeholder="0x..."
                className="h-10 w-full border border-ink/20 bg-ivory px-2.5 font-mono text-base sm:text-xs"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={escrowModeInput}
              onChange={(e) => setEscrowModeInput(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            <span>
              Enable <strong>Escrow Hold Mode</strong> (funds remain locked inside the
              contract until released below; leave unchecked to forward immediately to
              treasury on payment)
            </span>
          </label>

          {deployStep && (
            <p className="font-mono text-xs text-taupe">{deployStep}</p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" variant="primary" size="md" disabled={deploying}>
              <Lock className="h-4 w-4" />
              <span>
                {deploying ? "Deploying..." : "Deploy Contract with Wallet"}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleSaveAddresses}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Save Token Config</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Escrow Owner Settlement Actions */}
      {status?.deployed && (
        <div className="border border-ink/15 bg-sand/15 p-5 sm:p-6 space-y-4">
          <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
            Owner Escrow Actions (Escrow Hold Mode)
          </h3>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={actionOrderRef}
              onChange={(e) => setActionOrderRef(e.target.value)}
              placeholder="Payment Reference e.g. LN-PAY-..."
              className="h-11 flex-1 border border-ink/20 bg-ivory px-3 font-mono text-base sm:text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={runningOwnerTx || !actionOrderRef.trim()}
                onClick={() => handleEscrowSettlementAction("releaseEscrow")}
              >
                Release Escrow to Treasury
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={runningOwnerTx || !actionOrderRef.trim()}
                onClick={() => handleEscrowSettlementAction("refundOrder")}
              >
                Refund to Buyer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

