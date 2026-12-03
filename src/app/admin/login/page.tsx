"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { LaneenLogo } from "@/components/brand/LaneenLogo";
import { Button } from "@/components/ui/Button";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter both administrator email and password.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error during sign-in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between">
        <Link href="/">
          <LaneenLogo variant="lockup" size="sm" />
        </Link>
        <Link
          href="/"
          className="font-mono text-xs uppercase tracking-[0.14em] text-charcoal hover:text-ink"
        >
          Back to Storefront
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md border border-ink/15 bg-sand/25 p-8 sm:p-10 space-y-7">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-taupe">
            Studio Operations
          </p>
          <h1 className="text-2xl font-medium tracking-[-0.015em] text-ink">
            Administrator Sign In
          </h1>
          <p className="text-xs leading-relaxed text-charcoal">
            Protected access to inventory, catalogue, customer records, and
            verified NGN payment settlements.
          </p>
        </div>

        <form onSubmit={handleLogin} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@laneen.store"
              className="h-11 w-full border border-ink/25 bg-ivory px-3.5 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="h-11 w-full border border-ink/25 bg-ivory px-3.5 text-base sm:text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-ink">{error}</p>}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={loading}
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? "Signing In..." : "Sign In to Studio"}</span>
          </Button>
        </form>
      </div>

      <p className="text-center font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
        LANEEN · Protected Admin Console
      </p>
    </div>
  );
}
