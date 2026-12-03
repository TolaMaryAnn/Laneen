"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CartProvider } from "@/context/CartContext";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/cart/CartDrawer";

export function StoreShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  return (
    <CartProvider>
      {isAdminRoute ? (
        children
      ) : (
        <div className="flex min-h-screen flex-col overflow-x-clip bg-ivory text-ink">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <CartDrawer />
        </div>
      )}
    </CartProvider>
  );
}

