"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Coins,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/context/CartContext";
import { formatNGN } from "@/lib/format";
import { calculateShipping, NIGERIAN_STATES } from "@/lib/shipping";
import {
  connectInjectedWallet,
  executeEscrowCheckoutPayment,
  hasInjectedWallet,
  readWalletAssetBalance,
} from "@/lib/web3/browser-wallet";

type PaymentMethodId =
  | "PAYSTACK"
  | "FLUTTERWAVE"
  | "NAIRA_SMART_CONTRACT"
  | "CRYPTO";
type CryptoAssetId = "USDC" | "USDT" | "ETH";

interface ProviderSummary {
  id: PaymentMethodId;
  displayName: string;
  configured: boolean;
}

interface ChainOption {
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
}

interface FxRatesInfo {
  ngnPerUsd: number;
  usdPerEth: number;
  ngnPerEth: number;
  source: string;
}

interface CheckoutFormState {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  state: string;
  city: string;
  deliveryInstructions: string;
  paymentMethod: PaymentMethodId;
}

type FieldErrors = Partial<Record<keyof CheckoutFormState, string>>;

function shortenAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function CheckoutClient() {
  const { items, itemCount, subtotalNgn, isHydrated } = useCart();

  const [form, setForm] = useState<CheckoutFormState>({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    state: "Lagos",
    city: "",
    deliveryInstructions: "",
    paymentMethod: "PAYSTACK",
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  // Payment providers & Web3 state
  const [providersMeta, setProvidersMeta] = useState<ProviderSummary[]>([]);
  const [chains, setChains] = useState<ChainOption[]>([]);
  const [selectedChainId, setSelectedChainId] = useState<number>(8453);
  const [selectedCryptoAsset, setSelectedCryptoAsset] =
    useState<CryptoAssetId>("USDC");
  const [fxRates, setFxRates] = useState<FxRatesInfo>({
    ngnPerUsd: 1600,
    usdPerEth: 3200,
    ngnPerEth: 5120000,
    source: "reference",
  });

  const [walletAvailable, setWalletAvailable] = useState(false);
  const [walletAddress, setWalletAddress] = useState<`0x${string}` | null>(
    null
  );
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [activeTxHash, setActiveTxHash] = useState<string | null>(null);

  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    orderNumber: string;
    totalNgn: number;
    message: string;
  } | null>(null);

  useEffect(() => {
    setWalletAvailable(hasInjectedWallet());
    fetch("/api/payments/providers")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.providers)) setProvidersMeta(data.providers);
        if (data.web3?.supportedChains) {
          setChains(data.web3.supportedChains);
          if (typeof data.web3.chainId === "number") {
            setSelectedChainId(data.web3.chainId);
          }
        }
        if (data.rates) setFxRates(data.rates);
      })
      .catch(() => {});
  }, []);

  const selectedChain = useMemo(
    () => chains.find((c) => c.chainId === selectedChainId) ?? chains[0],
    [chains, selectedChainId]
  );

  // Read connected wallet asset balance whenever wallet / asset / network changes
  useEffect(() => {
    if (
      !walletAddress ||
      (form.paymentMethod !== "CRYPTO" &&
        form.paymentMethod !== "NAIRA_SMART_CONTRACT")
    ) {
      setWalletBalance(null);
      return;
    }

    const asset =
      form.paymentMethod === "NAIRA_SMART_CONTRACT"
        ? "CNGN"
        : selectedCryptoAsset;
    const decimals = asset === "ETH" ? 18 : 6;
    const tokenAddr =
      asset === "ETH" ? undefined : selectedChain?.tokens?.[asset];

    readWalletAssetBalance({
      address: walletAddress,
      asset,
      tokenAddress: tokenAddr,
      decimals,
    })
      .then((res) => setWalletBalance(`${res.formatted} ${asset}`))
      .catch(() => setWalletBalance(null));
  }, [
    walletAddress,
    walletChainId,
    form.paymentMethod,
    selectedCryptoAsset,
    selectedChain,
  ]);

  const shippingQuote = useMemo(
    () => calculateShipping(form.state, subtotalNgn),
    [form.state, subtotalNgn]
  );

  const totalPayableNgn = subtotalNgn + shippingQuote.feeNgn;

  const estimatedCryptoDisplay = useMemo(() => {
    if (form.paymentMethod === "NAIRA_SMART_CONTRACT") {
      return `${totalPayableNgn.toLocaleString("en-NG")} cNGN`;
    }
    if (selectedCryptoAsset === "ETH") {
      return `${(totalPayableNgn / fxRates.ngnPerEth).toFixed(6)} ETH`;
    }
    return `${(totalPayableNgn / fxRates.ngnPerUsd).toFixed(2)} ${selectedCryptoAsset}`;
  }, [form.paymentMethod, selectedCryptoAsset, totalPayableNgn, fxRates]);

  const providerConfigured = (id: PaymentMethodId): boolean => {
    if (id === "CRYPTO") return Boolean(selectedChain?.escrowAddress);
    if (id === "NAIRA_SMART_CONTRACT") {
      return Boolean(
        selectedChain?.escrowAddress && selectedChain?.tokens?.CNGN
      );
    }
    const found = providersMeta.find((p) => p.id === id);
    return found?.configured ?? id === "PAYSTACK";
  };

  const handleConnectWallet = async () => {
    setSubmitError(null);
    try {
      const { address, chainId } = await connectInjectedWallet();
      setWalletAddress(address);
      setWalletChainId(chainId);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not connect Web3 wallet."
      );
    }
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = "Enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email address for order receipts.";
    }
    const cleanPhone = form.phone.replace(/[\s\-()]/g, "");
    if (!/^(\+?\d{10,15})$/.test(cleanPhone)) {
      next.phone = "Enter a valid Nigerian or international phone number.";
    }
    if (!form.address.trim() || form.address.trim().length < 6) {
      next.address = "Enter a complete street delivery address.";
    }
    if (!form.state.trim()) {
      next.state = "Select a delivery state.";
    }
    if (!form.city.trim()) {
      next.city = "Enter your city or local area.";
    }
    return next;
  };

  const processHostedGateway = async (
    orderId: string,
    orderNumber: string,
    totalNgn: number,
    provider: "PAYSTACK" | "FLUTTERWAVE"
  ) => {
    setStatusMessage(
      `Initializing ${provider === "PAYSTACK" ? "Paystack" : "Flutterwave"} secure checkout...`
    );
    const payRes = await fetch("/api/payments/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, provider }),
    });

    const payData = await payRes.json();
    if (!payRes.ok || !payData.payment?.authorizationUrl) {
      setPendingOrder({
        orderId,
        orderNumber,
        totalNgn,
        message:
          payData.error ??
          `${provider} gateway could not be initialized. Your order is saved safely so you can retry.`,
      });
      return;
    }

    window.location.assign(payData.payment.authorizationUrl);
  };

  const processOnChainEscrow = async (
    orderId: string,
    orderNumber: string,
    totalNgn: number,
    provider: "CRYPTO" | "NAIRA_SMART_CONTRACT"
  ) => {
    const connected =
      walletAddress ?? (await connectInjectedWallet()).address;
    setWalletAddress(connected);

    const asset =
      provider === "NAIRA_SMART_CONTRACT" ? "CNGN" : selectedCryptoAsset;

    setStatusMessage("Requesting verified smart contract payment quote...");
    const initRes = await fetch("/api/payments/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        provider,
        asset,
        chainId: selectedChainId,
      }),
    });

    const initData = await initRes.json();
    if (!initRes.ok || !initData.payment?.web3) {
      setPendingOrder({
        orderId,
        orderNumber,
        totalNgn,
        message:
          initData.error ??
          "Smart contract checkout could not be quoted for the selected chain.",
      });
      return;
    }

    const web3 = initData.payment.web3 as {
      chainId: number;
      smartContractRef: `0x${string}`;
      asset: "ETH" | "USDC" | "USDT" | "CNGN";
      tokenAddress?: `0x${string}`;
      amountUnits: string;
      explorerUrl?: string;
    };

    const { txHash } = await executeEscrowCheckoutPayment({
      account: connected,
      chainId: web3.chainId,
      rpcUrl: selectedChain?.rpcUrl,
      contractAddress: web3.smartContractRef,
      asset: web3.asset,
      tokenAddress: web3.tokenAddress,
      amountUnits: web3.amountUnits,
      expectedNgnAmount: totalNgn,
      orderReference: initData.payment.reference,
      onStatus: (msg) => setStatusMessage(msg),
    });

    setActiveTxHash(txHash);
    setStatusMessage("Verifying OrderPaid event log on blockchain RPC...");

    const confirmRes = await fetch("/api/payments/confirm-onchain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reference: initData.payment.reference,
        txHash,
        walletAddress: connected,
      }),
    });

    const confirmData = await confirmRes.json();
    if (!confirmRes.ok) {
      setPendingOrder({
        orderId,
        orderNumber,
        totalNgn,
        message:
          confirmData.error ??
          `Transaction ${txHash} broadcast. Verify status using reference ${initData.payment.reference}.`,
      });
      return;
    }

    window.location.assign(
      `/order-confirmation?reference=${encodeURIComponent(
        initData.payment.reference
      )}&txHash=${encodeURIComponent(txHash)}`
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError("Check highlighted fields above before continuing.");
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    setStatusMessage(null);

    try {
      let targetOrderId = pendingOrder?.orderId;
      let targetOrderNumber = pendingOrder?.orderNumber;
      let targetTotal = pendingOrder?.totalNgn;

      if (!targetOrderId) {
        setStatusMessage("Reserving stock and creating your order...");
        const orderRes = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer: {
              fullName: form.fullName.trim(),
              email: form.email.trim(),
              phone: form.phone.trim(),
            },
            shipping: {
              addressLine: form.address.trim(),
              city: form.city.trim(),
              state: form.state,
              deliveryInstructions: form.deliveryInstructions.trim(),
            },
            items: items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
            paymentProvider: form.paymentMethod,
          }),
        });

        const orderData = await orderRes.json();
        if (!orderRes.ok) {
          setSubmitError(
            orderData.error ??
              "Unable to create order. Check your details and try again."
          );
          return;
        }
        targetOrderId = orderData.order.orderId;
        targetOrderNumber = orderData.order.orderNumber;
        targetTotal = orderData.order.totalNgn;
      }

      if (
        form.paymentMethod === "PAYSTACK" ||
        form.paymentMethod === "FLUTTERWAVE"
      ) {
        await processHostedGateway(
          targetOrderId!,
          targetOrderNumber!,
          targetTotal!,
          form.paymentMethod
        );
      } else {
        await processOnChainEscrow(
          targetOrderId!,
          targetOrderNumber!,
          targetTotal!,
          form.paymentMethod
        );
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Payment flow interrupted. Your bag is intact so you can retry safely."
      );
    } finally {
      setSubmitting(false);
      setStatusMessage(null);
    }
  };

  const updateField = <K extends keyof CheckoutFormState>(
    key: K,
    value: CheckoutFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  if (!isHydrated) {
    return (
      <section className="py-20">
        <Container>
          <div className="border border-ink/12 bg-sand/15 p-12 text-center text-sm text-charcoal">
            Preparing checkout...
          </div>
        </Container>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="py-16 sm:py-20">
        <Container className="max-w-2xl">
          <div className="border border-ink/15 bg-sand/20 p-8 sm:p-10 text-center space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
              Checkout
            </p>
            <h1 className="text-3xl font-medium text-ink">
              Your bag is empty
            </h1>
            <p className="text-sm text-charcoal">
              Add at least one LANEEN object to your bag before proceeding to checkout.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/shop">
                <Button variant="primary" size="md">
                  Browse Objects
                </Button>
              </Link>
              <Link href="/cart">
                <Button variant="outline" size="md">
                  View Bag
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const isWeb3Selected =
    form.paymentMethod === "CRYPTO" ||
    form.paymentMethod === "NAIRA_SMART_CONTRACT";

  const orderSummaryContent = (
    <div className="space-y-5">
      <ul className="divide-y divide-ink/12 max-h-[320px] overflow-y-auto pr-1">
        {items.map((item) => (
          <li key={item.variantId} className="flex gap-3.5 py-3.5 first:pt-0">
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 border border-ink/12 bg-ivory">
              <Image
                src={item.image}
                alt={`${item.name} in ${item.colorName}`}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {item.name}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-charcoal">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-ink/25"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  <span className="truncate">{item.colorName}</span>
                  <span>× {item.quantity}</span>
                </div>
              </div>
              <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-ink">
                {formatNGN(item.priceNgn * item.quantity)}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2.5 border-y border-ink/12 py-4 text-sm">
        <div className="flex justify-between">
          <span className="text-charcoal">Subtotal</span>
          <span className="font-mono tabular-nums text-ink">
            {formatNGN(subtotalNgn)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-charcoal">Shipping ({form.state})</span>
          <span className="font-mono tabular-nums text-ink">
            {shippingQuote.isComplimentary
              ? "Complimentary"
              : formatNGN(shippingQuote.feeNgn)}
          </span>
        </div>
        <div className="flex justify-between text-xs text-charcoal">
          <span>Payment Rail</span>
          <span className="font-mono uppercase text-taupe">
            {form.paymentMethod.replace(/_/g, " ")}
          </span>
        </div>
        {isWeb3Selected && (
          <div className="flex justify-between text-xs text-charcoal">
            <span>Est. On-Chain Quote</span>
            <span className="font-mono text-ink">{estimatedCryptoDisplay}</span>
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
          Total Payable
        </span>
        <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
          {formatNGN(totalPayableNgn)}
        </span>
      </div>
    </div>
  );

  return (
    <section className="py-10 sm:py-14 lg:py-20">
      <Container>
        <div className="border-b border-ink/12 pb-6 sm:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                Checkout · NGN &amp; Smart Contract
              </p>
              <h1 className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-medium tracking-[-0.02em] text-ink">
                Delivery &amp; Payment
              </h1>
            </div>
            <Link
              href="/cart"
              className="font-mono text-xs uppercase tracking-[0.12em] text-charcoal underline decoration-ink/30 underline-offset-4 hover:text-ink"
            >
              Edit Bag ({itemCount})
            </Link>
          </div>
        </div>

        {/* Mobile Collapsible Order Summary Accordion */}
        <div className="mt-6 border border-ink/15 bg-sand/25 lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobileSummary((prev) => !prev)}
            aria-expanded={showMobileSummary}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-ink">
              <ChevronDown
                className={`h-4 w-4 text-taupe transition-transform ${
                  showMobileSummary ? "rotate-180" : ""
                }`}
              />
              <span>
                {showMobileSummary ? "Hide" : "Show"} Order Summary ({itemCount})
              </span>
            </span>
            <span className="font-mono text-base font-semibold tabular-nums text-ink">
              {formatNGN(totalPayableNgn)}
            </span>
          </button>
          {showMobileSummary && (
            <div className="border-t border-ink/12 px-4 py-4">
              {orderSummaryContent}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 lg:mt-10 grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12"
        >
          {/* Left Column: Contact, Delivery & Multi-Rail Payment */}
          <div className="lg:col-span-7 space-y-9">
            {/* 01 / Contact Information */}
            <fieldset className="space-y-4">
              <legend className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                01 / Contact Information
              </legend>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                >
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  placeholder="Chinedu Okafor"
                  className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                />
                {errors.fullName && (
                  <p className="text-xs font-medium text-ink">{errors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                  >
                    Email Address *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="chinedu@studio.ng"
                    className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                  />
                  {errors.email && (
                    <p className="text-xs font-medium text-ink">{errors.email}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="text-xs font-medium text-ink">{errors.phone}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* 02 / Delivery Details */}
            <fieldset className="space-y-4 border-t border-ink/12 pt-8">
              <legend className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                02 / Delivery Destination
              </legend>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                >
                  Street Address *
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  placeholder="14 Adeola Odeku Street, Victoria Island"
                  className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                />
                {errors.address && (
                  <p className="text-xs font-medium text-ink">{errors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-state"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                  >
                    State *
                  </label>
                  <select
                    id="checkout-state"
                    value={form.state}
                    onChange={(e) => updateField("state", e.target.value)}
                    className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p className="text-xs font-medium text-ink">{errors.state}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                  >
                    City / LGA *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Eti-Osa / Ikeja / Wuse II"
                    className="h-12 w-full border border-ink/25 bg-ivory px-4 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                  />
                  {errors.city && (
                    <p className="text-xs font-medium text-ink">{errors.city}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-instructions"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-ink"
                >
                  Delivery Note (Optional)
                </label>
                <textarea
                  id="checkout-instructions"
                  rows={2}
                  value={form.deliveryInstructions}
                  onChange={(e) =>
                    updateField("deliveryInstructions", e.target.value)
                  }
                  placeholder="Estate gate code, preferred reception drop-off, or landmark..."
                  className="w-full border border-ink/25 bg-ivory p-3.5 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-3 border border-ink/12 bg-sand/20 p-4 text-xs text-charcoal">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
                <div>
                  <p className="font-medium text-ink">
                    {shippingQuote.zoneLabel} ·{" "}
                    {shippingQuote.isComplimentary
                      ? "Complimentary"
                      : formatNGN(shippingQuote.feeNgn)}
                  </p>
                  <p className="mt-0.5">
                    Estimated arrival: {shippingQuote.estimatedDelivery}
                  </p>
                </div>
              </div>
            </fieldset>

            {/* 03 / Payment Rails (Real NGN Cards/Transfers + EVM Escrow Smart Contract) */}
            <fieldset className="space-y-4 border-t border-ink/12 pt-8">
              <legend className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                03 / Payment Rail
              </legend>

              <div className="space-y-3">
                {/* 1. Paystack */}
                <label
                  className={`flex items-start justify-between gap-3 border p-4 cursor-pointer transition-colors ${
                    form.paymentMethod === "PAYSTACK"
                      ? "border-ink bg-sand/30"
                      : "border-ink/20 bg-ivory hover:border-taupe"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PAYSTACK"
                      checked={form.paymentMethod === "PAYSTACK"}
                      onChange={() => updateField("paymentMethod", "PAYSTACK")}
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-taupe" />
                        <p className="text-sm font-medium text-ink">
                          Paystack — Card, Bank Transfer &amp; USSD (NGN)
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-charcoal">
                        Instant Nigerian Naira checkout via Mastercard, Verve, Visa,
                        instant transfer, or USSD with cryptographic webhook settlement.
                      </p>
                    </div>
                  </div>
                  <Badge tone={providerConfigured("PAYSTACK") ? "charcoal" : "outline"}>
                    {providerConfigured("PAYSTACK") ? "Ready" : "Key Needed"}
                  </Badge>
                </label>

                {/* 2. Flutterwave */}
                <label
                  className={`flex items-start justify-between gap-3 border p-4 cursor-pointer transition-colors ${
                    form.paymentMethod === "FLUTTERWAVE"
                      ? "border-ink bg-sand/30"
                      : "border-ink/20 bg-ivory hover:border-taupe"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="FLUTTERWAVE"
                      checked={form.paymentMethod === "FLUTTERWAVE"}
                      onChange={() => updateField("paymentMethod", "FLUTTERWAVE")}
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-taupe" />
                        <p className="text-sm font-medium text-ink">
                          Flutterwave — NGN Cards, Bank &amp; Mobile Money
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-charcoal">
                        Secondary direct Naira rail verified strictly against
                        Flutterwave v3 settlement APIs.
                      </p>
                    </div>
                  </div>
                  <Badge tone={providerConfigured("FLUTTERWAVE") ? "charcoal" : "outline"}>
                    {providerConfigured("FLUTTERWAVE") ? "Ready" : "Key Needed"}
                  </Badge>
                </label>

                {/* 3. Naira Smart Contract (cNGN) */}
                <label
                  className={`flex items-start justify-between gap-3 border p-4 cursor-pointer transition-colors ${
                    form.paymentMethod === "NAIRA_SMART_CONTRACT"
                      ? "border-ink bg-sand/30"
                      : "border-ink/20 bg-ivory hover:border-taupe"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="NAIRA_SMART_CONTRACT"
                      checked={form.paymentMethod === "NAIRA_SMART_CONTRACT"}
                      onChange={() =>
                        updateField("paymentMethod", "NAIRA_SMART_CONTRACT")
                      }
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-taupe" />
                        <p className="text-sm font-medium text-ink">
                          cNGN Smart Contract Escrow (1:1 On-Chain Naira)
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-charcoal">
                        Pay exact 1:1 cNGN directly into{" "}
                        <span className="font-mono">LaneenCheckoutEscrow</span> via
                        your Web3 wallet with verifiable OrderPaid settlement.
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      providerConfigured("NAIRA_SMART_CONTRACT")
                        ? "charcoal"
                        : "sand"
                    }
                  >
                    {providerConfigured("NAIRA_SMART_CONTRACT")
                      ? "Live On-Chain"
                      : "Contract Ready"}
                  </Badge>
                </label>

                {/* 4. Crypto (USDC / USDT / ETH) */}
                <label
                  className={`flex items-start justify-between gap-3 border p-4 cursor-pointer transition-colors ${
                    form.paymentMethod === "CRYPTO"
                      ? "border-ink bg-sand/30"
                      : "border-ink/20 bg-ivory hover:border-taupe"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CRYPTO"
                      checked={form.paymentMethod === "CRYPTO"}
                      onChange={() => updateField("paymentMethod", "CRYPTO")}
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Coins className="h-4 w-4 text-taupe" />
                        <p className="text-sm font-medium text-ink">
                          USDC · USDT · ETH Smart Contract Checkout
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-charcoal">
                        Connect MetaMask, Coinbase Wallet, or Rabby to settle in
                        USDC, USDT, or native ETH via our audited Solidity escrow.
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={providerConfigured("CRYPTO") ? "charcoal" : "sand"}
                  >
                    {providerConfigured("CRYPTO")
                      ? "Live On-Chain"
                      : "Contract Ready"}
                  </Badge>
                </label>
              </div>

              {/* Web3 Smart Contract Interactive Wallet Panel */}
              {isWeb3Selected && (
                <div className="border border-ink/20 bg-sand/20 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                        Web3 Smart Contract Settlement
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                        Quote: {estimatedCryptoDisplay}{" "}
                        <span className="font-normal text-xs text-charcoal">
                          ({formatNGN(totalPayableNgn)})
                        </span>
                      </p>
                    </div>

                    {walletAddress ? (
                      <div className="flex items-center gap-2 border border-ink/20 bg-ivory px-3 py-2 text-xs">
                        <Check className="h-3.5 w-3.5 text-charcoal" />
                        <span className="font-mono text-ink">
                          {shortenAddress(walletAddress)}
                        </span>
                        {walletBalance && (
                          <span className="font-mono text-taupe">
                            · {walletBalance}
                          </span>
                        )}
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleConnectWallet}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>Connect Wallet</span>
                      </Button>
                    )}
                  </div>

                  {/* Chain + Asset selectors */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="web3-chain"
                        className="block font-mono text-[11px] uppercase tracking-[0.1em] text-charcoal"
                      >
                        EVM Network
                      </label>
                      <select
                        id="web3-chain"
                        value={selectedChainId}
                        onChange={(e) => setSelectedChainId(Number(e.target.value))}
                        className="h-11 w-full border border-ink/20 bg-ivory px-3 text-base sm:text-xs font-mono text-ink"
                      >
                        {chains.map((ch) => (
                          <option key={ch.chainId} value={ch.chainId}>
                            {ch.name} {ch.escrowAddress ? "✓ Escrow Deployed" : "(Deploy Needed)"}
                          </option>
                        ))}
                      </select>
                    </div>

                    {form.paymentMethod === "CRYPTO" && (
                      <div className="space-y-1">
                        <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-charcoal">
                          Settlement Token
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(["USDC", "USDT", "ETH"] as const).map((asset) => (
                            <button
                              key={asset}
                              type="button"
                              onClick={() => setSelectedCryptoAsset(asset)}
                              className={`h-11 border font-mono text-xs transition-colors cursor-pointer ${
                                selectedCryptoAsset === asset
                                  ? "border-ink bg-ink text-ivory"
                                  : "border-ink/20 bg-ivory text-charcoal hover:border-taupe"
                              }`}
                            >
                              {asset}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-ink/10 pt-3 text-[11px] font-mono text-charcoal space-y-1">
                    <p>
                      Escrow Contract:{" "}
                      {selectedChain?.escrowAddress ? (
                        <span className="text-ink break-all">
                          {selectedChain.escrowAddress}
                        </span>
                      ) : (
                        <span className="text-taupe">
                          Not configured on {selectedChain?.name ?? "network"}. Deploy in{" "}
                          <Link href="/admin" className="underline text-ink">
                            Admin Console
                          </Link>{" "}
                          or run npm run contract:deploy.
                        </span>
                      )}
                    </p>
                    {!walletAvailable && (
                      <p className="text-taupe">
                        Mobile tip: open this URL inside MetaMask, Coinbase Wallet, or
                        Trust Wallet&apos;s dApp browser to sign cleanly on phone.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </fieldset>

            {statusMessage && (
              <div className="border border-taupe bg-sand/30 p-4 font-mono text-xs text-ink">
                {statusMessage}
                {activeTxHash && (
                  <p className="mt-1 break-all text-taupe">Tx: {activeTxHash}</p>
                )}
              </div>
            )}

            {submitError && (
              <div className="border border-ink bg-ivory p-4 text-sm text-ink space-y-1">
                <p>{submitError}</p>
              </div>
            )}

            {pendingOrder && (
              <div className="border border-taupe bg-sand/35 p-5 space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink">
                  Order Saved · Payment Initialization Attention Needed
                </p>
                <p className="text-sm leading-relaxed text-charcoal">
                  {pendingOrder.message} Total payable:{" "}
                  {formatNGN(pendingOrder.totalNgn)}.
                </p>
                <p className="font-mono text-xs text-taupe">
                  Order Reference: {pendingOrder.orderNumber}
                </p>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
            >
              <Lock className="h-4 w-4" />
              <span>
                {submitting
                  ? statusMessage || "Processing..."
                  : isWeb3Selected
                    ? `Sign & Pay ${estimatedCryptoDisplay} On-Chain`
                    : pendingOrder
                      ? `Retry ${form.paymentMethod} Payment (${formatNGN(pendingOrder.totalNgn)})`
                      : `Pay ${formatNGN(totalPayableNgn)} with ${
                          form.paymentMethod === "FLUTTERWAVE"
                            ? "Flutterwave"
                            : "Paystack"
                        }`}
              </span>
            </Button>
          </div>

          {/* Right Column: Desktop Sticky Order Summary */}
          <aside className="hidden lg:block lg:col-span-5">
            <div className="sticky top-28 border border-ink/15 bg-sand/25 p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-ink/12 pb-4">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-taupe">
                  Order Summary
                </h2>
                <span className="font-mono text-xs text-ink">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
              </div>

              {orderSummaryContent}

              <div className="flex items-start gap-2.5 text-xs text-charcoal border-t border-ink/10 pt-4">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
                <p>
                  No raw card numbers or private keys touch LANEEN servers. Orders
                  confirm strictly upon Paystack, Flutterwave, or on-chain{" "}
                  <span className="font-mono">OrderPaid</span> settlement.
                </p>
              </div>

              {selectedChain?.explorerUrl && selectedChain.escrowAddress && isWeb3Selected && (
                <a
                  href={`${selectedChain.explorerUrl}/address/${selectedChain.escrowAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal underline underline-offset-4 hover:text-ink"
                >
                  <span>Inspect Escrow Smart Contract</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </aside>
        </form>
      </Container>
    </section>
  );
}
