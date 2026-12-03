"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { AdminWeb3Console } from "@/components/admin/AdminWeb3Console";
import { LaneenLogo } from "@/components/brand/LaneenLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatNGN } from "@/lib/format";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "orders"
  | "customers"
  | "web3";

interface SummaryData {
  verifiedRevenueNgn: number;
  totalOrdersCount: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  customersCount: number;
  lowStockCount: number;
  lowStockAlerts: Array<{
    variantId: string;
    sku: string;
    productName: string;
    colorName: string;
    available: number;
    threshold: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    status: string;
    paymentStatus: string;
    paymentProvider: string;
    totalNgn: number;
    createdAt: string;
    latestPaymentRef: string | null;
  }>;
}

interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  _count?: { products: number };
}

interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  basePriceNgn: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  category: AdminCategory;
  variants: Array<{
    id: string;
    sku: string;
    colorName: string;
    colorHex: string;
    priceNgn: number;
    images: string[];
    inventory: {
      quantity: number;
      reserved: number;
      lowStockThreshold: number;
    } | null;
  }>;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string;
  totalNgn: number;
  createdAt: string;
  customer: { fullName: string; email: string; phone: string };
  items: Array<{
    id: string;
    productName: string;
    colorName: string;
    quantity: number;
    lineTotalNgn: number;
  }>;
  shippingInfo: {
    city: string;
    state: string;
    addressLine: string;
    trackingCode: string | null;
  } | null;
  payments: Array<{
    id: string;
    reference: string;
    provider: string;
    status: string;
    channel: string | null;
    onChainTxHash: string | null;
  }>;
}

interface AdminCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  orderCount: number;
  paidTotalNgn: number;
  createdAt: string;
}

export function AdminDashboardClient({
  adminEmail,
  storageMode,
}: {
  adminEmail: string;
  storageMode: "postgresql" | "local-json";
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);

  // Inventory inline edits
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  // Order status/tracking inline edits
  const [orderStatusDrafts, setOrderStatusDrafts] = useState<
    Record<string, { status: string; trackingCode: string }>
  >({});
  // Customer inline edits
  const [customerDrafts, setCustomerDrafts] = useState<
    Record<string, { fullName: string; phone: string }>
  >({});
  // Category edit state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  // Add Product modal/panel state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    slug: "",
    name: "",
    subtitle: "",
    shortDescription: "",
    description: "",
    basePriceNgn: "120000",
    categorySlug: "desk-hardware",
    sku: "",
    colorName: "Obsidian Ink",
    colorHex: "#20201E",
    stock: "10",
    imageUrl: "/images/products/monolith-dock-ink.jpg",
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  // Add Category form state
  const [catForm, setCatForm] = useState({
    slug: "",
    name: "",
    tagline: "",
    description: "",
    image: "/images/products/monolith-dock-stone.jpg",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, prodRes, catRes, ordRes, custRes] = await Promise.all([
        fetch("/api/admin/summary"),
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/customers"),
      ]);

      if (sumRes.status === 401) {
        router.push("/admin/login");
        return;
      }

      const [sumData, prodData, catData, ordData, custData] = await Promise.all([
        sumRes.json(),
        prodRes.json(),
        catRes.json(),
        ordRes.json(),
        custRes.json(),
      ]);

      if (sumRes.ok) setSummary(sumData.summary);
      if (prodRes.ok) {
        setProducts(prodData.products);
        const drafts: Record<string, number> = {};
        for (const p of prodData.products as AdminProduct[]) {
          for (const v of p.variants) {
            drafts[v.id] = v.inventory?.quantity ?? 0;
          }
        }
        setStockDrafts(drafts);
      }
      if (catRes.ok) setCategories(catData.categories);
      if (ordRes.ok) {
        setOrders(ordData.orders);
        const ordDrafts: Record<string, { status: string; trackingCode: string }> = {};
        for (const o of ordData.orders as AdminOrder[]) {
          ordDrafts[o.id] = {
            status: o.status,
            trackingCode: o.shippingInfo?.trackingCode ?? "",
          };
        }
        setOrderStatusDrafts(ordDrafts);
      }
      if (custRes.ok) {
        setCustomers(custData.customers);
        const custDrafts: Record<string, { fullName: string; phone: string }> = {};
        for (const c of custData.customers as AdminCustomer[]) {
          custDrafts[c.id] = { fullName: c.fullName, phone: c.phone };
        }
        setCustomerDrafts(custDrafts);
      }
    } catch {
      setBanner({ type: "err", text: "Failed to load admin records." });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    setBanner(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Upload failed." });
        return;
      }
      setProdForm((prev) => ({ ...prev, imageUrl: data.url }));
      setBanner({ type: "ok", text: `Uploaded product image: ${data.url}` });
    } catch {
      setBanner({ type: "err", text: "Image upload failed." });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);

    if (editingProductId) {
      const res = await fetch(`/api/admin/products/${editingProductId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: prodForm.name,
          subtitle: prodForm.subtitle,
          shortDescription: prodForm.shortDescription,
          description: prodForm.description,
          basePriceNgn: Number(prodForm.basePriceNgn),
          categorySlug: prodForm.categorySlug,
          isFeatured: prodForm.isFeatured,
          isBestSeller: prodForm.isBestSeller,
          isNewArrival: prodForm.isNewArrival,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Failed to update product." });
        return;
      }
      setBanner({ type: "ok", text: `Updated "${data.product.name}".` });
      setShowProductForm(false);
      setEditingProductId(null);
      await loadAll();
      return;
    }

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: prodForm.slug,
        name: prodForm.name,
        subtitle: prodForm.subtitle,
        shortDescription: prodForm.shortDescription,
        description: prodForm.description,
        basePriceNgn: Number(prodForm.basePriceNgn),
        categorySlug: prodForm.categorySlug,
        isFeatured: prodForm.isFeatured,
        isBestSeller: prodForm.isBestSeller,
        isNewArrival: prodForm.isNewArrival,
        specifications: [{ label: "Material", value: "Anodised Aluminium" }],
        variants: [
          {
            sku: prodForm.sku,
            colorName: prodForm.colorName,
            colorHex: prodForm.colorHex,
            priceNgn: Number(prodForm.basePriceNgn),
            stock: Number(prodForm.stock),
            images: [prodForm.imageUrl],
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Failed to add product." });
      return;
    }

    setBanner({ type: "ok", text: `Created product "${data.product.name}".` });
    setShowProductForm(false);
    await loadAll();
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Unable to delete product." });
      return;
    }
    setBanner({ type: "ok", text: `Deleted product "${name}".` });
    await loadAll();
  };

  const handleSaveInventory = async (variantId: string) => {
    const quantity = stockDrafts[variantId] ?? 0;
    const res = await fetch(`/api/admin/inventory/${variantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Inventory update failed." });
      return;
    }
    setBanner({ type: "ok", text: "Inventory updated." });
    await loadAll();
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (editingCategoryId) {
      const res = await fetch(`/api/admin/categories/${editingCategoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catForm.name,
          tagline: catForm.tagline,
          description: catForm.description,
          image: catForm.image,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Failed to update category." });
        return;
      }
      setBanner({ type: "ok", text: `Updated category "${data.category.name}".` });
      setEditingCategoryId(null);
      setCatForm({
        slug: "",
        name: "",
        tagline: "",
        description: "",
        image: "/images/products/monolith-dock-stone.jpg",
      });
      await loadAll();
      return;
    }

    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Failed to create category." });
      return;
    }
    setBanner({ type: "ok", text: `Category "${data.category.name}" created.` });
    setCatForm({
      slug: "",
      name: "",
      tagline: "",
      description: "",
      image: "/images/products/monolith-dock-stone.jpg",
    });
    await loadAll();
  };

  const handleSaveCustomer = async (customerId: string) => {
    const draft = customerDrafts[customerId];
    if (!draft) return;
    const res = await fetch(`/api/admin/customers/${customerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Failed to update customer." });
      return;
    }
    setBanner({ type: "ok", text: `Updated customer "${data.customer.fullName}".` });
    await loadAll();
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Could not remove category." });
      return;
    }
    setBanner({ type: "ok", text: "Category removed." });
    await loadAll();
  };

  const handleSaveOrder = async (orderId: string) => {
    const draft = orderStatusDrafts[orderId];
    if (!draft) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error ?? "Failed to update order." });
      return;
    }
    setBanner({ type: "ok", text: `Updated order ${data.order.orderNumber}.` });
    await loadAll();
  };

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-ink/12 bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <Link href="/admin" className="shrink-0">
              <LaneenLogo variant="lockup" size="sm" />
            </Link>
            <Badge tone="sand" className="hidden xs:inline-flex">
              Studio Admin
            </Badge>
            <Badge tone="outline" className="hidden sm:inline-flex">
              {storageMode === "postgresql" ? "PostgreSQL" : "Local Store"}
            </Badge>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden md:inline font-mono text-xs text-charcoal">
              {adminEmail}
            </span>
            <Link
              href="/"
              className="border border-ink/20 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-ink hover:border-ink"
            >
              Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-ink/20 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-charcoal hover:border-ink hover:text-ink cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-ink/10 bg-sand/20">
          <div className="mx-auto flex max-w-[1360px] items-center gap-1.5 sm:gap-2 overflow-x-auto px-4 py-2 sm:px-8 lg:px-12">
            {(
              [
                { id: "overview", label: "Summary", icon: ShoppingBag },
                { id: "products", label: "Products", icon: Package },
                { id: "categories", label: "Categories", icon: Tag },
                { id: "orders", label: "Orders", icon: RefreshCw },
                { id: "customers", label: "Customers", icon: Users },
                { id: "web3", label: "Smart Contract", icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    active
                      ? "bg-ink text-ivory"
                      : "text-charcoal hover:bg-ivory hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8 sm:py-10 lg:px-12 space-y-8">
        {banner && (
          <div
            className={`border p-4 text-sm flex items-center justify-between gap-3 ${
              banner.type === "ok"
                ? "border-taupe bg-sand/30 text-ink"
                : "border-ink bg-ivory text-ink"
            }`}
          >
            <span className="min-w-0 break-words">{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="shrink-0 font-mono text-xs uppercase cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="border border-ink/12 bg-sand/15 p-12 text-center text-sm text-charcoal">
            Loading studio records...
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && summary && (
              <div className="space-y-10">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="border border-ink/15 bg-sand/25 p-5 space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Verified Sales
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                      {formatNGN(summary.verifiedRevenueNgn)}
                    </p>
                  </div>
                  <div className="border border-ink/15 bg-ivory p-5 space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Total Orders
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                      {summary.totalOrdersCount}
                    </p>
                  </div>
                  <div className="border border-ink/15 bg-ivory p-5 space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Paid Orders
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                      {summary.paidOrdersCount}
                    </p>
                  </div>
                  <div className="border border-ink/15 bg-ivory p-5 space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Customers
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                      {summary.customersCount}
                    </p>
                  </div>
                  <div className="border border-ink/15 bg-ivory p-5 space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-taupe">
                      Low Stock Variants
                    </p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                      {summary.lowStockCount}
                    </p>
                  </div>
                </div>

                {summary.lowStockAlerts.length > 0 && (
                  <div className="border border-ink/15 bg-sand/20 p-6 space-y-4">
                    <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                      Low Stock Attention
                    </h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {summary.lowStockAlerts.map((alert) => (
                        <div
                          key={alert.variantId}
                          className="border border-ink/12 bg-ivory p-4 flex items-center justify-between"
                        >
                          <div>
                            <p className="text-sm font-medium text-ink">
                              {alert.productName}
                            </p>
                            <p className="text-xs text-charcoal">
                              {alert.colorName} · {alert.sku}
                            </p>
                          </div>
                          <Badge tone="taupe">{alert.available} left</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border border-ink/15 bg-ivory">
                  <div className="border-b border-ink/12 px-6 py-4 flex items-center justify-between">
                    <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                      Recent Orders
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab("orders")}
                    >
                      Manage All
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-ink/10 font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
                        <tr>
                          <th className="px-6 py-3">Order</th>
                          <th className="px-6 py-3">Customer</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Payment</th>
                          <th className="px-6 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {summary.recentOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td className="px-6 py-3.5 font-mono text-xs">
                              {ord.orderNumber}
                            </td>
                            <td className="px-6 py-3.5">
                              <p className="font-medium text-ink">
                                {ord.customerName}
                              </p>
                              <p className="text-xs text-charcoal">
                                {ord.customerEmail}
                              </p>
                            </td>
                            <td className="px-6 py-3.5">
                              <Badge tone="outline">
                                {ord.status.replace(/_/g, " ")}
                              </Badge>
                            </td>
                            <td className="px-6 py-3.5">
                              <Badge
                                tone={
                                  ord.paymentStatus === "SUCCEEDED"
                                    ? "charcoal"
                                    : "sand"
                                }
                              >
                                {ord.paymentStatus}
                              </Badge>
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                              {formatNGN(ord.totalNgn)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCTS & INVENTORY TAB */}
            {activeTab === "products" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-2xl font-medium text-ink">
                    Products &amp; Inventory ({products.length})
                  </h2>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setEditingProductId(null);
                      setShowProductForm((prev) => !prev);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>{showProductForm ? "Close Form" : "Add Product"}</span>
                  </Button>
                </div>

                {showProductForm && (
                  <form
                    onSubmit={handleSaveProduct}
                    className="border border-ink/15 bg-sand/25 p-6 sm:p-8 space-y-5"
                  >
                    <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                      {editingProductId ? "Edit Product" : "New LANEEN Product"}
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {!editingProductId && (
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Slug *
                          </label>
                          <input
                            type="text"
                            required
                            value={prodForm.slug}
                            onChange={(e) =>
                              setProdForm({ ...prodForm, slug: e.target.value })
                            }
                            placeholder="desk-pen-rest-02"
                            className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                          />
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.name}
                          onChange={(e) =>
                            setProdForm({ ...prodForm, name: e.target.value })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Subtitle *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.subtitle}
                          onChange={(e) =>
                            setProdForm({ ...prodForm, subtitle: e.target.value })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Category *
                        </label>
                        <select
                          value={prodForm.categorySlug}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              categorySlug: e.target.value,
                            })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.slug}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Base Price (NGN) *
                        </label>
                        <input
                          type="number"
                          required
                          value={prodForm.basePriceNgn}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              basePriceNgn: e.target.value,
                            })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Short Description *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.shortDescription}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              shortDescription: e.target.value,
                            })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[11px] uppercase">
                          Full Description *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.description}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              description: e.target.value,
                            })
                          }
                          className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                        />
                      </div>
                    </div>

                    {!editingProductId && (
                      <div className="grid grid-cols-1 gap-4 border-t border-ink/12 pt-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Initial SKU *
                          </label>
                          <input
                            type="text"
                            required
                            value={prodForm.sku}
                            onChange={(e) =>
                              setProdForm({ ...prodForm, sku: e.target.value })
                            }
                            placeholder="LN-NEW-01"
                            className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Finish Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={prodForm.colorName}
                            onChange={(e) =>
                              setProdForm({
                                ...prodForm,
                                colorName: e.target.value,
                              })
                            }
                            className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Hex Colour
                          </label>
                          <input
                            type="text"
                            value={prodForm.colorHex}
                            onChange={(e) =>
                              setProdForm({
                                ...prodForm,
                                colorHex: e.target.value,
                              })
                            }
                            className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Initial Stock
                          </label>
                          <input
                            type="number"
                            value={prodForm.stock}
                            onChange={(e) =>
                              setProdForm({ ...prodForm, stock: e.target.value })
                            }
                            className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-mono text-[11px] uppercase">
                            Upload Photo
                          </label>
                          <label className="flex h-10 items-center justify-center gap-2 border border-ink/25 bg-ivory px-3 text-xs uppercase tracking-wider cursor-pointer hover:border-ink">
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {uploadingImage ? "Uploading..." : "Choose File"}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleImageUpload(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-6 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={prodForm.isFeatured}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              isFeatured: e.target.checked,
                            })
                          }
                        />
                        <span>Featured</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={prodForm.isBestSeller}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              isBestSeller: e.target.checked,
                            })
                          }
                        />
                        <span>Best Seller</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={prodForm.isNewArrival}
                          onChange={(e) =>
                            setProdForm({
                              ...prodForm,
                              isNewArrival: e.target.checked,
                            })
                          }
                        />
                        <span>New Arrival</span>
                      </label>
                    </div>

                    <Button type="submit" variant="primary" size="md">
                      {editingProductId ? "Save Changes" : "Create Product"}
                    </Button>
                  </form>
                )}

                <div className="space-y-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="border border-ink/15 bg-ivory p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          {product.variants[0]?.images[0] && (
                            <div className="relative h-16 w-16 border border-ink/12 bg-sand/20 shrink-0">
                              <Image
                                src={product.variants[0].images[0]}
                                alt={product.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div>
                            <h3 className="text-base font-medium text-ink">
                              {product.name}
                            </h3>
                            <p className="text-xs text-charcoal">
                              {product.category.name} ·{" "}
                              <span className="font-mono">
                                {formatNGN(product.basePriceNgn)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingProductId(product.id);
                              setProdForm((prev) => ({
                                ...prev,
                                name: product.name,
                                subtitle: product.subtitle,
                                shortDescription: product.shortDescription,
                                description: product.description,
                                basePriceNgn: String(product.basePriceNgn),
                                categorySlug: product.category.slug,
                                isFeatured: product.isFeatured,
                                isBestSeller: product.isBestSeller,
                                isNewArrival: product.isNewArrival,
                              }));
                              setShowProductForm(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleDeleteProduct(product.id, product.name)
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </Button>
                        </div>
                      </div>

                      {/* Per-variant Inventory controls */}
                      <div className="grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                        {product.variants.map((variant) => (
                          <div
                            key={variant.id}
                            className="flex items-center justify-between gap-3 border border-ink/12 bg-sand/15 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-ink flex items-center gap-2">
                                <span
                                  className="inline-block h-3 w-3 border border-ink/20"
                                  style={{ backgroundColor: variant.colorHex }}
                                />
                                <span>{variant.colorName}</span>
                              </p>
                              <p className="font-mono text-[11px] text-taupe">
                                {variant.sku} · Reserved:{" "}
                                {variant.inventory?.reserved ?? 0}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                value={stockDrafts[variant.id] ?? 0}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [variant.id]: Number(e.target.value),
                                  }))
                                }
                                className="h-8 w-16 border border-ink/20 bg-ivory px-2 text-center font-mono text-xs"
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSaveInventory(variant.id)}
                              >
                                Save
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CATEGORIES TAB */}
            {activeTab === "categories" && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form
                  onSubmit={handleSaveCategory}
                  className="lg:col-span-5 border border-ink/15 bg-sand/25 p-6 space-y-4 h-fit"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                      {editingCategoryId ? "Edit Category" : "Add Category"}
                    </h2>
                    {editingCategoryId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(null);
                          setCatForm({
                            slug: "",
                            name: "",
                            tagline: "",
                            description: "",
                            image: "/images/products/monolith-dock-stone.jpg",
                          });
                        }}
                        className="font-mono text-[11px] uppercase underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  {!editingCategoryId && (
                    <input
                      type="text"
                      required
                      placeholder="Slug (e.g. desk-mats)"
                      value={catForm.slug}
                      onChange={(e) =>
                        setCatForm({ ...catForm, slug: e.target.value })
                      }
                      className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                    />
                  )}
                  <input
                    type="text"
                    required
                    placeholder="Display Name"
                    value={catForm.name}
                    onChange={(e) =>
                      setCatForm({ ...catForm, name: e.target.value })
                    }
                    className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Short Tagline"
                    value={catForm.tagline}
                    onChange={(e) =>
                      setCatForm({ ...catForm, tagline: e.target.value })
                    }
                    className="h-10 w-full border border-ink/20 bg-ivory px-3 text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Category description"
                    value={catForm.description}
                    onChange={(e) =>
                      setCatForm({ ...catForm, description: e.target.value })
                    }
                    className="w-full border border-ink/20 bg-ivory p-3 text-sm"
                  />
                  <Button type="submit" variant="primary" size="md" fullWidth>
                    {editingCategoryId ? "Save Category" : "Create Category"}
                  </Button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-ink/15 bg-ivory p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-ink">
                          {cat.name}{" "}
                          <span className="font-mono text-xs text-taupe">
                            ({cat.slug})
                          </span>
                        </p>
                        <p className="text-xs text-charcoal mt-0.5">
                          {cat.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="outline">
                          {cat._count?.products ?? 0} objects
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingCategoryId(cat.id);
                            setCatForm({
                              slug: cat.slug,
                              name: cat.name,
                              tagline: cat.tagline,
                              description: cat.description,
                              image: cat.image,
                            });
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCategory(cat.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ORDERS & PAYMENTS TAB */}
            {activeTab === "orders" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-medium text-ink">
                  Orders &amp; Payment Verification ({orders.length})
                </h2>

                {orders.length === 0 ? (
                  <div className="border border-ink/12 bg-sand/15 p-10 text-center text-sm text-charcoal">
                    No customer orders have been recorded yet.
                  </div>
                ) : (
                  orders.map((order) => {
                    const draft = orderStatusDrafts[order.id] ?? {
                      status: order.status,
                      trackingCode: order.shippingInfo?.trackingCode ?? "",
                    };
                    const latestPay = order.payments[0];
                    return (
                      <div
                        key={order.id}
                        className="border border-ink/15 bg-ivory p-6 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-4">
                          <div>
                            <p className="font-mono text-sm font-semibold text-ink">
                              {order.orderNumber}
                            </p>
                            <p className="text-xs text-charcoal">
                              {order.customer.fullName} · {order.customer.email} ·{" "}
                              {order.customer.phone}
                            </p>
                            {order.shippingInfo && (
                              <p className="text-xs text-taupe mt-1">
                                Ship to: {order.shippingInfo.addressLine},{" "}
                                {order.shippingInfo.city}, {order.shippingInfo.state}
                              </p>
                            )}
                          </div>
                          <div className="text-right space-y-1">
                            <p className="font-mono text-base font-semibold tabular-nums text-ink">
                              {formatNGN(order.totalNgn)}
                            </p>
                            <div className="flex justify-end gap-2">
                              <Badge
                                tone={
                                  order.paymentStatus === "SUCCEEDED"
                                    ? "charcoal"
                                    : "sand"
                                }
                              >
                                {order.paymentProvider} · {order.paymentStatus}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="text-xs text-charcoal space-y-1">
                            {order.items.map((item) => (
                              <p key={item.id}>
                                {item.productName} ({item.colorName}) ×{" "}
                                {item.quantity} — {formatNGN(item.lineTotalNgn)}
                              </p>
                            ))}
                            {latestPay && (
                              <p className="font-mono text-[11px] text-taupe pt-1">
                                Tx Ref: {latestPay.reference}
                                {latestPay.channel ? ` · ${latestPay.channel}` : ""}
                                {latestPay.onChainTxHash
                                  ? ` · On-Chain: ${latestPay.onChainTxHash}`
                                  : ""}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setOrderStatusDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, status: e.target.value },
                                }))
                              }
                              className="h-9 border border-ink/20 bg-ivory px-2.5 text-xs font-mono"
                            >
                              <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="PROCESSING">PROCESSING</option>
                              <option value="SHIPPED">SHIPPED</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>

                            <input
                              type="text"
                              placeholder="Tracking code"
                              value={draft.trackingCode}
                              onChange={(e) =>
                                setOrderStatusDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...draft,
                                    trackingCode: e.target.value,
                                  },
                                }))
                              }
                              className="h-9 w-36 border border-ink/20 bg-ivory px-2.5 text-xs font-mono"
                            />

                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleSaveOrder(order.id)}
                            >
                              Update
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* CUSTOMERS TAB */}
            {activeTab === "customers" && (
              <div className="border border-ink/15 bg-ivory">
                <div className="border-b border-ink/12 px-6 py-4">
                  <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-taupe">
                    Customer Directory ({customers.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-ink/10 font-mono text-[11px] uppercase tracking-[0.12em] text-charcoal">
                      <tr>
                        <th className="px-6 py-3">Name</th>
                        <th className="px-6 py-3">Email</th>
                        <th className="px-6 py-3">Phone</th>
                        <th className="px-6 py-3">Orders</th>
                        <th className="px-6 py-3 text-right">Verified Spend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/10">
                      {customers.map((c) => {
                        const draft = customerDrafts[c.id] ?? {
                          fullName: c.fullName,
                          phone: c.phone,
                        };
                        return (
                          <tr key={c.id}>
                            <td className="px-6 py-3">
                              <input
                                type="text"
                                value={draft.fullName}
                                onChange={(e) =>
                                  setCustomerDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, fullName: e.target.value },
                                  }))
                                }
                                className="h-9 w-44 border border-ink/20 bg-ivory px-2.5 text-sm text-ink"
                              />
                            </td>
                            <td className="px-6 py-3 text-charcoal">{c.email}</td>
                            <td className="px-6 py-3">
                              <input
                                type="text"
                                value={draft.phone}
                                onChange={(e) =>
                                  setCustomerDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: { ...draft, phone: e.target.value },
                                  }))
                                }
                                className="h-9 w-36 border border-ink/20 bg-ivory px-2.5 font-mono text-xs text-charcoal"
                              />
                            </td>
                            <td className="px-6 py-3 font-mono text-xs">
                              {c.orderCount}
                            </td>
                            <td className="px-6 py-3 text-right font-mono tabular-nums">
                              <div className="flex items-center justify-end gap-3">
                                <span>{formatNGN(c.paidTotalNgn)}</span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSaveCustomer(c.id)}
                                >
                                  Save
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SMART CONTRACT & WEB3 TAB */}
            {activeTab === "web3" && (
              <AdminWeb3Console onNotify={(msg) => setBanner(msg)} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
