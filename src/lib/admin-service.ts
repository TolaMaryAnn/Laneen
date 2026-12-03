import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AdminAuthError } from "@/lib/admin-auth";
import {
  generateLocalId,
  mutateLocalStore,
  readLocalStore,
} from "@/lib/local-store";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { ProductSpecification } from "@/types/store";

export class AdminServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AdminServiceError";
    this.statusCode = statusCode;
  }
}

export function handleAdminApiError(error: unknown) {
  if (error instanceof AdminAuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  if (error instanceof AdminServiceError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  return NextResponse.json(
    {
      error:
        error instanceof Error ? error.message : "Administrative operation failed.",
    },
    { status: 500 }
  );
}

export function assertDatabaseReady() {
  // Both PostgreSQL (via Prisma) and durable local store are supported.
  return true;
}

export async function getAdminSummaryData() {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const paidOrders = store.orders.filter((o) => o.paymentStatus === "SUCCEEDED");
    const verifiedRevenueNgn = paidOrders.reduce((s, o) => s + o.totalNgn, 0);
    const pendingOrdersCount = store.orders.filter(
      (o) => o.status === "PENDING_PAYMENT"
    ).length;

    const varById = new Map(store.variants.map((v) => [v.id, v]));
    const prodById = new Map(store.products.map((p) => [p.id, p]));
    const custById = new Map(store.customers.map((c) => [c.id, c]));

    const lowStockAlerts = store.inventories
      .filter((inv) => inv.quantity - inv.reserved <= inv.lowStockThreshold)
      .map((inv) => {
        const v = varById.get(inv.variantId);
        const p = v ? prodById.get(v.productId) : undefined;
        return {
          variantId: inv.variantId,
          sku: v?.sku ?? "",
          productName: p?.name ?? "Unknown",
          colorName: v?.colorName ?? "",
          available: Math.max(0, inv.quantity - inv.reserved),
          threshold: inv.lowStockThreshold,
        };
      });

    const recentOrders = [...store.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8)
      .map((o) => {
        const cust = custById.get(o.customerId);
        const latestPay = store.payments
          .filter((p) => p.orderId === o.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        return {
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: cust?.fullName ?? "Guest",
          customerEmail: cust?.email ?? "",
          status: o.status,
          paymentStatus: o.paymentStatus,
          paymentProvider: o.paymentProvider,
          totalNgn: o.totalNgn,
          createdAt: o.createdAt,
          latestPaymentRef: latestPay?.reference ?? null,
        };
      });

    return {
      verifiedRevenueNgn,
      totalOrdersCount: store.orders.length,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount,
      customersCount: store.customers.length,
      lowStockCount: lowStockAlerts.length,
      lowStockAlerts,
      recentOrders,
    };
  }

  const [
    paidOrdersAggregate,
    totalOrdersCount,
    paidOrdersCount,
    pendingOrdersCount,
    customersCount,
    lowStockItems,
    recentOrders,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: "SUCCEEDED" },
      _sum: { totalNgn: true },
    }),
    prisma.order.count(),
    prisma.order.count({ where: { paymentStatus: "SUCCEEDED" } }),
    prisma.order.count({ where: { status: "PENDING_PAYMENT" } }),
    prisma.customer.count(),
    prisma.inventory.findMany({
      include: {
        variant: {
          include: { product: { select: { name: true, slug: true } } },
        },
      },
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { fullName: true, email: true } },
        payments: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: { provider: true, status: true, reference: true },
        },
      },
    }),
  ]);

  const lowStockAlerts = lowStockItems.filter(
    (inv) => inv.quantity - inv.reserved <= inv.lowStockThreshold
  );

  return {
    verifiedRevenueNgn: paidOrdersAggregate._sum.totalNgn ?? 0,
    totalOrdersCount,
    paidOrdersCount,
    pendingOrdersCount,
    customersCount,
    lowStockCount: lowStockAlerts.length,
    lowStockAlerts: lowStockAlerts.map((inv) => ({
      variantId: inv.variantId,
      sku: inv.variant.sku,
      productName: inv.variant.product.name,
      colorName: inv.variant.colorName,
      available: Math.max(0, inv.quantity - inv.reserved),
      threshold: inv.lowStockThreshold,
    })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.fullName,
      customerEmail: o.customer.email,
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentProvider: o.paymentProvider,
      totalNgn: o.totalNgn,
      createdAt: o.createdAt.toISOString(),
      latestPaymentRef: o.payments[0]?.reference ?? null,
    })),
  };
}

export async function adminListProducts() {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const catById = new Map(store.categories.map((c) => [c.id, c]));
    const invByVar = new Map(store.inventories.map((i) => [i.variantId, i]));

    return [...store.products]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((p) => ({
        ...p,
        category: catById.get(p.categoryId)!,
        variants: store.variants
          .filter((v) => v.productId === p.id)
          .map((v) => ({
            ...v,
            inventory: invByVar.get(v.id) ?? null,
          })),
      }));
  }

  return prisma.product.findMany({
    include: {
      category: true,
      variants: {
        include: { inventory: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function adminCreateProduct(data: {
  slug: string;
  name: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  basePriceNgn: number;
  categorySlug: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  shippingNote: string;
  specifications: ProductSpecification[];
  variants: Array<{
    sku: string;
    colorName: string;
    colorHex: string;
    priceNgn: number;
    stock: number;
    images: string[];
  }>;
}) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const cat = draft.categories.find((c) => c.slug === data.categorySlug);
      if (!cat) {
        throw new AdminServiceError(
          `Category '${data.categorySlug}' was not found.`,
          404
        );
      }
      if (draft.products.some((p) => p.slug === data.slug)) {
        throw new AdminServiceError(
          `A product with slug '${data.slug}' already exists.`,
          409
        );
      }
      const now = new Date().toISOString();
      const prodId = generateLocalId("prod");
      const newProd = {
        id: prodId,
        slug: data.slug,
        name: data.name,
        subtitle: data.subtitle,
        shortDescription: data.shortDescription,
        description: data.description,
        basePriceNgn: data.basePriceNgn,
        isFeatured: data.isFeatured,
        isBestSeller: data.isBestSeller,
        isNewArrival: data.isNewArrival,
        popularityScore: 70,
        releasedAt: now,
        shippingNote: data.shippingNote,
        specifications: data.specifications,
        categoryId: cat.id,
        createdAt: now,
        updatedAt: now,
      };
      draft.products.push(newProd);

      const createdVars = [];
      for (const v of data.variants) {
        if (draft.variants.some((ev) => ev.sku === v.sku)) {
          throw new AdminServiceError(`SKU '${v.sku}' already exists.`, 409);
        }
        const varId = generateLocalId("var");
        const localVar = {
          id: varId,
          productId: prodId,
          sku: v.sku,
          colorName: v.colorName,
          colorHex: v.colorHex,
          priceNgn: v.priceNgn,
          images: v.images,
          createdAt: now,
          updatedAt: now,
        };
        const inv = {
          id: generateLocalId("inv"),
          variantId: varId,
          quantity: v.stock,
          reserved: 0,
          lowStockThreshold: 5,
          updatedAt: now,
        };
        draft.variants.push(localVar);
        draft.inventories.push(inv);
        createdVars.push({ ...localVar, inventory: inv });
      }

      return { ...newProd, category: cat, variants: createdVars };
    });
  }

  const category = await prisma.category.findUnique({
    where: { slug: data.categorySlug },
  });
  if (!category) {
    throw new AdminServiceError(
      `Category '${data.categorySlug}' was not found.`,
      404
    );
  }
  const existingSlug = await prisma.product.findUnique({
    where: { slug: data.slug },
  });
  if (existingSlug) {
    throw new AdminServiceError(
      `A product with slug '${data.slug}' already exists.`,
      409
    );
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        slug: data.slug,
        name: data.name,
        subtitle: data.subtitle,
        shortDescription: data.shortDescription,
        description: data.description,
        basePriceNgn: data.basePriceNgn,
        isFeatured: data.isFeatured,
        isBestSeller: data.isBestSeller,
        isNewArrival: data.isNewArrival,
        shippingNote: data.shippingNote,
        specifications: data.specifications as unknown as Prisma.InputJsonValue,
        categoryId: category.id,
      },
    });

    for (const variant of data.variants) {
      const createdVariant = await tx.productVariant.create({
        data: {
          productId: product.id,
          sku: variant.sku,
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          priceNgn: variant.priceNgn,
          images: variant.images,
        },
      });
      await tx.inventory.create({
        data: {
          variantId: createdVariant.id,
          quantity: variant.stock,
          lowStockThreshold: 5,
        },
      });
    }

    return tx.product.findUnique({
      where: { id: product.id },
      include: {
        category: true,
        variants: { include: { inventory: true } },
      },
    });
  });
}

export async function adminUpdateProduct(
  id: string,
  data: {
    name?: string;
    subtitle?: string;
    shortDescription?: string;
    description?: string;
    basePriceNgn?: number;
    categorySlug?: string;
    isFeatured?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    shippingNote?: string;
  }
) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const prod = draft.products.find((p) => p.id === id);
      if (!prod) {
        throw new AdminServiceError("Product not found.", 404);
      }
      if (data.categorySlug) {
        const cat = draft.categories.find((c) => c.slug === data.categorySlug);
        if (!cat) {
          throw new AdminServiceError(
            `Category '${data.categorySlug}' not found.`,
            404
          );
        }
        prod.categoryId = cat.id;
      }
      if (data.name !== undefined) prod.name = data.name;
      if (data.subtitle !== undefined) prod.subtitle = data.subtitle;
      if (data.shortDescription !== undefined)
        prod.shortDescription = data.shortDescription;
      if (data.description !== undefined) prod.description = data.description;
      if (data.basePriceNgn !== undefined)
        prod.basePriceNgn = data.basePriceNgn;
      if (data.isFeatured !== undefined) prod.isFeatured = data.isFeatured;
      if (data.isBestSeller !== undefined)
        prod.isBestSeller = data.isBestSeller;
      if (data.isNewArrival !== undefined)
        prod.isNewArrival = data.isNewArrival;
      if (data.shippingNote !== undefined)
        prod.shippingNote = data.shippingNote;
      prod.updatedAt = new Date().toISOString();

      const cat = draft.categories.find((c) => c.id === prod.categoryId)!;
      const vars = draft.variants
        .filter((v) => v.productId === prod.id)
        .map((v) => ({
          ...v,
          inventory:
            draft.inventories.find((i) => i.variantId === v.id) ?? null,
        }));
      return { ...prod, category: cat, variants: vars };
    });
  }

  const { categorySlug, ...fields } = data;
  let categoryId: string | undefined;
  if (categorySlug) {
    const cat = await prisma.category.findUnique({ where: { slug: categorySlug } });
    if (!cat) {
      throw new AdminServiceError(`Category '${categorySlug}' not found.`, 404);
    }
    categoryId = cat.id;
  }

  return prisma.product.update({
    where: { id },
    data: {
      ...fields,
      ...(categoryId ? { categoryId } : {}),
    },
    include: {
      category: true,
      variants: { include: { inventory: true } },
    },
  });
}

export async function adminDeleteProduct(id: string) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const varIds = new Set(
        draft.variants.filter((v) => v.productId === id).map((v) => v.id)
      );
      if (draft.orderItems.some((oi) => varIds.has(oi.variantId))) {
        throw new AdminServiceError(
          "Cannot delete a product that already belongs to existing customer orders. Set its inventory to 0 instead.",
          409
        );
      }
      draft.products = draft.products.filter((p) => p.id !== id);
      draft.variants = draft.variants.filter((v) => v.productId !== id);
      draft.inventories = draft.inventories.filter(
        (i) => !varIds.has(i.variantId)
      );
      return { deleted: true };
    });
  }

  const referencedOrderItems = await prisma.orderItem.count({
    where: { variant: { productId: id } },
  });
  if (referencedOrderItems > 0) {
    throw new AdminServiceError(
      "Cannot delete a product that already belongs to existing customer orders. Set its inventory to 0 instead.",
      409
    );
  }
  await prisma.product.delete({ where: { id } });
  return { deleted: true };
}

export async function adminUpdateInventory(
  variantId: string,
  quantity: number,
  lowStockThreshold?: number
) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const now = new Date().toISOString();
      let inv = draft.inventories.find((i) => i.variantId === variantId);
      if (!inv) {
        inv = {
          id: generateLocalId("inv"),
          variantId,
          quantity,
          reserved: 0,
          lowStockThreshold: lowStockThreshold ?? 5,
          updatedAt: now,
        };
        draft.inventories.push(inv);
      } else {
        inv.quantity = quantity;
        if (lowStockThreshold !== undefined) {
          inv.lowStockThreshold = lowStockThreshold;
        }
        inv.updatedAt = now;
      }
      return inv;
    });
  }

  return prisma.inventory.upsert({
    where: { variantId },
    update: {
      quantity,
      ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {}),
    },
    create: {
      variantId,
      quantity,
      lowStockThreshold: lowStockThreshold ?? 5,
    },
  });
}

export async function adminListCategories() {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    return [...store.categories]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({
        ...c,
        _count: {
          products: store.products.filter((p) => p.categoryId === c.id).length,
        },
      }));
  }

  return prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
}

export async function adminCreateCategory(data: {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
}) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      if (draft.categories.some((c) => c.slug === data.slug)) {
        throw new AdminServiceError("Category slug already exists.", 409);
      }
      const now = new Date().toISOString();
      const cat = {
        id: generateLocalId("cat"),
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      draft.categories.push(cat);
      return { ...cat, _count: { products: 0 } };
    });
  }

  const exists = await prisma.category.findUnique({
    where: { slug: data.slug },
  });
  if (exists) {
    throw new AdminServiceError("Category slug already exists.", 409);
  }
  return prisma.category.create({
    data,
    include: { _count: { select: { products: true } } },
  });
}

export async function adminUpdateCategory(
  id: string,
  data: { name?: string; tagline?: string; description?: string; image?: string }
) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const cat = draft.categories.find((c) => c.id === id);
      if (!cat) throw new AdminServiceError("Category not found.", 404);
      if (data.name !== undefined) cat.name = data.name;
      if (data.tagline !== undefined) cat.tagline = data.tagline;
      if (data.description !== undefined) cat.description = data.description;
      if (data.image !== undefined) cat.image = data.image;
      cat.updatedAt = new Date().toISOString();
      return {
        ...cat,
        _count: {
          products: draft.products.filter((p) => p.categoryId === cat.id).length,
        },
      };
    });
  }

  return prisma.category.update({
    where: { id },
    data,
    include: { _count: { select: { products: true } } },
  });
}

export async function adminDeleteCategory(id: string) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const count = draft.products.filter((p) => p.categoryId === id).length;
      if (count > 0) {
        throw new AdminServiceError(
          "Reassign or remove products in this category before deleting it.",
          409
        );
      }
      draft.categories = draft.categories.filter((c) => c.id !== id);
      return { deleted: true };
    });
  }

  const productCount = await prisma.product.count({
    where: { categoryId: id },
  });
  if (productCount > 0) {
    throw new AdminServiceError(
      "Reassign or remove products in this category before deleting it.",
      409
    );
  }
  await prisma.category.delete({ where: { id } });
  return { deleted: true };
}

export async function adminListOrders() {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const custById = new Map(store.customers.map((c) => [c.id, c]));
    return [...store.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => ({
        ...o,
        customer: custById.get(o.customerId) ?? {
          fullName: "Guest",
          email: "",
          phone: "",
        },
        items: store.orderItems.filter((i) => i.orderId === o.id),
        shippingInfo:
          store.shippingInfos.find((s) => s.orderId === o.id) ?? null,
        payments: store.payments
          .filter((p) => p.orderId === o.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }));
  }

  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: true,
      items: true,
      shippingInfo: true,
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          provider: true,
          status: true,
          currency: true,
          amountNgn: true,
          reference: true,
          channel: true,
          paidAt: true,
          blockchainNetwork: true,
          walletAddress: true,
          onChainTxHash: true,
          smartContractRef: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function adminUpdateOrder(
  id: string,
  data: {
    status?:
    | "PENDING_PAYMENT"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED";
    trackingCode?: string;
  }
) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const order = draft.orders.find((o) => o.id === id);
      if (!order) throw new AdminServiceError("Order not found.", 404);
      const now = new Date().toISOString();
      if (data.status) {
        order.status = data.status;
        order.updatedAt = now;
      }
      const ship = draft.shippingInfos.find((s) => s.orderId === id);
      if (ship) {
        if (data.trackingCode !== undefined) {
          ship.trackingCode = data.trackingCode || null;
        }
        if (data.status === "SHIPPED") ship.dispatchedAt = now;
        if (data.status === "DELIVERED") ship.deliveredAt = now;
        ship.updatedAt = now;
      }

      const customer = draft.customers.find((c) => c.id === order.customerId)!;
      return {
        ...order,
        customer,
        items: draft.orderItems.filter((i) => i.orderId === order.id),
        shippingInfo: ship ?? null,
        payments: draft.payments
          .filter((p) => p.orderId === order.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      };
    });
  }

  return prisma.$transaction(async (tx) => {
    if (data.status) {
      await tx.order.update({
        where: { id },
        data: { status: data.status },
      });
    }

    if (
      data.trackingCode !== undefined ||
      data.status === "SHIPPED" ||
      data.status === "DELIVERED"
    ) {
      await tx.shippingInfo.updateMany({
        where: { orderId: id },
        data: {
          ...(data.trackingCode !== undefined
            ? { trackingCode: data.trackingCode || null }
            : {}),
          ...(data.status === "SHIPPED" ? { dispatchedAt: new Date() } : {}),
          ...(data.status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
        },
      });
    }

    return tx.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: true,
        shippingInfo: true,
        payments: { orderBy: { createdAt: "desc" } },
      },
    });
  });
}

export async function adminListCustomers() {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    return [...store.customers]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => {
        const orders = store.orders.filter((o) => o.customerId === c.id);
        const paidTotalNgn = orders
          .filter((o) => o.paymentStatus === "SUCCEEDED")
          .reduce((s, o) => s + o.totalNgn, 0);
        return {
          id: c.id,
          fullName: c.fullName,
          email: c.email,
          phone: c.phone,
          createdAt: c.createdAt,
          orderCount: orders.length,
          paidTotalNgn,
        };
      });
  }

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      orders: {
        select: {
          id: true,
          orderNumber: true,
          totalNgn: true,
          paymentStatus: true,
          createdAt: true,
        },
      },
    },
  });

  return customers.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    createdAt: c.createdAt.toISOString(),
    orderCount: c.orders.length,
    paidTotalNgn: c.orders
      .filter((o) => o.paymentStatus === "SUCCEEDED")
      .reduce((sum, o) => sum + o.totalNgn, 0),
  }));
}

export async function adminUpdateCustomer(
  id: string,
  data: { fullName?: string; phone?: string }
) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const cust = draft.customers.find((c) => c.id === id);
      if (!cust) throw new AdminServiceError("Customer not found.", 404);
      if (data.fullName !== undefined) cust.fullName = data.fullName;
      if (data.phone !== undefined) cust.phone = data.phone;
      cust.updatedAt = new Date().toISOString();
      return cust;
    });
  }

  return prisma.customer.update({
    where: { id },
    data,
  });
}
