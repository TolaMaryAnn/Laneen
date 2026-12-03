"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/context/CartContext";

export function ClearCartOnConfirmed({ shouldClear }: { shouldClear: boolean }) {
  const { clearCart } = useCart();

  useEffect(() => {
    if (shouldClear) {
      clearCart();
    }
  }, [shouldClear, clearCart]);

  return null;
}

export function RetryPaymentButton({
  orderNumber,
  provider,
}: {
  orderNumber: string;
  provider?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRetry = async () => {
    if (provider === "CRYPTO" || provider === "NAIRA_SMART_CONTRACT") {
      router.push("/checkout");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/payments/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber }),
      });
      const data = await res.json();
      if (!res.ok || !data.payment?.authorizationUrl) {
        setError(data.error ?? "Unable to restart checkout payment right now.");
        return;
      }
      window.location.assign(data.payment.authorizationUrl);
    } catch {
      setError("Network error while restarting payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="primary"
        size="md"
        onClick={handleRetry}
        disabled={loading}
      >
        <RotateCcw className="h-4 w-4" />
        <span>
          {loading
            ? "Starting Payment..."
            : provider === "CRYPTO" || provider === "NAIRA_SMART_CONTRACT"
              ? "Return to Wallet Checkout"
              : "Retry Payment"}
        </span>
      </Button>
      {error && <p className="text-xs font-medium text-ink">{error}</p>}
    </div>
  );
}
