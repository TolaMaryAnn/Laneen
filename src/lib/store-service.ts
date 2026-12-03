import { Prisma } from "@prisma/client";
import { LANEEN_CATEGORIES, LANEEN_PRODUCTS } from "@/data/catalog";
import {
  generateLocalId,
  mutateLocalStore,
  readLocalStore,
} from "@/lib/local-store";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { calculateShipping } from "@/lib/shipping";
import type {
  Category,
  CategorySlug,
  Product,
  ProductSpecification,
} from "@/types/store";

export class StoreServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "StoreServiceError";
    this.statusCode = statusCode;
  }
}

type DbProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: true;
    variants: {
      include: {
        inventory: true;
      };
    };
  };
}>;

function mapDbProduct(p: DbProductWithRelations): Product {
  const specs = Array.isArray(p.specifications)
    ? (p.specifications as unknown as ProductSpecification[])
    : [];

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    subtitle: p.subtitle,
    categorySlug: p.category.slug as CategorySlug,
    categoryName: p.category.name,
    shortDescription: p.shortDescription,
    description: p.description,
    basePriceNgn: p.basePriceNgn,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNewArrival: p.isNewArrival,
    popularityScore: p.popularityScore,
    releasedAt: p.releasedAt.toISOString().slice(0, 10),
    shippingNote: p.shippingNote,
    specifications: specs,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      colorName: v.colorName,
      colorHex: v.colorHex,
      priceNgn: v.priceNgn,
      stock: Math.max(
        0,
        (v.inventory?.quantity ?? 0) - (v.inventory?.reserved ?? 0)
      ),
      images: v.images,
    })),
  };
}

export async function fetchAllProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    try {
      const store = await readLocalStore();
      const catById = new Map(store.categories.map((c) => [c.id, c]));
      const invByVariant = new Map(
        store.inventories.map((i) => [i.variantId, i])
      );

      return store.products
        .map((p) => {
          const cat = catById.get(p.categoryId);
          const vars = store.variants
            .filter((v) => v.productId === p.id)
            .map((v) => {
              const inv = invByVariant.get(v.id);
              return {
                id: v.id,
                sku: v.sku,
                colorName: v.colorName,
                colorHex: v.colorHex,
                priceNgn: v.priceNgn,
                stock: Math.max(0, (inv?.quantity ?? 0) - (inv?.reserved ?? 0)),
                images: v.images,
              };
            });

          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            subtitle: p.subtitle,
            categorySlug: (cat?.slug ?? "desk-hardware") as CategorySlug,
            categoryName: cat?.name ?? "Desk Hardware",
            shortDescription: p.shortDescription,
            description: p.description,
            basePriceNgn: p.basePriceNgn,
            isFeatured: p.isFeatured,
            isBestSeller: p.isBestSeller,
            isNewArrival: p.isNewArrival,
            popularityScore: p.popularityScore,
            releasedAt: p.releasedAt.slice(0, 10),
            shippingNote: p.shippingNote,
            specifications: p.specifications,
            variants: vars,
          };
        })
        .sort((a, b) => b.popularityScore - a.popularityScore);
    } catch {
      return LANEEN_PRODUCTS;
    }
  }

  try {
    const rows = await prisma.product.findMany({
      include: {
        category: true,
        variants: {
          include: { inventory: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { popularityScore: "desc" },
    });
    if (rows.length === 0) return LANEEN_PRODUCTS;
    return rows.map(mapDbProduct);
  } catch {
    return LANEEN_PRODUCTS;
  }
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | undefined> {
  if (!isDatabaseConfigured()) {
    const products = await fetchAllProducts();
    return products.find((p) => p.slug === slug);
  }

  try {
    const row = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        variants: {
          include: { inventory: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!row) {
      return LANEEN_PRODUCTS.find((p) => p.slug === slug);
    }
    return mapDbProduct(row);
  } catch {
    return LANEEN_PRODUCTS.find((p) => p.slug === slug);
  }
}

export async function fetchAllCategories(): Promise<Category[]> {
  if (!isDatabaseConfigured()) {
    try {
      const store = await readLocalStore();
      return store.categories
        .map((c) => ({
          slug: c.slug as CategorySlug,
          name: c.name,
          tagline: c.tagline,
          description: c.description,
          image: c.image,
          productCount: store.products.filter((p) => p.categoryId === c.id)
            .length,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return LANEEN_CATEGORIES;
    }
  }

  try {
    const rows = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: "asc" },
    });
    if (rows.length === 0) return LANEEN_CATEGORIES;
    return rows.map((c) => ({
      slug: c.slug as CategorySlug,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      image: c.image,
      productCount: c._count.products,
    }));
  } catch {
    return LANEEN_CATEGORIES;
  }
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `LN-${year}-${suffix}`;
}

export interface CreateOrderInput {
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  shipping: {
    addressLine: string;
    city: string;
    state: string;
    deliveryInstructions?: string;
  };
  items: Array<{
    variantId: string;
    quantity: number;
  }>;
  paymentProvider:
  | "PAYSTACK"
  | "FLUTTERWAVE"
  | "CRYPTO"
  | "NAIRA_SMART_CONTRACT";
}

export async function createPendingOrder(input: CreateOrderInput) {
  if (!isDatabaseConfigured()) {
    return mutateLocalStore((draft) => {
      const now = new Date().toISOString();
      let customer = draft.customers.find(
        (c) => c.email.toLowerCase() === input.customer.email.toLowerCase()
      );
      if (customer) {
        customer.fullName = input.customer.fullName;
        customer.phone = input.customer.phone;
        customer.updatedAt = now;
      } else {
        customer = {
          id: generateLocalId("cust"),
          email: input.customer.email,
          fullName: input.customer.fullName,
          phone: input.customer.phone,
          createdAt: now,
          updatedAt: now,
        };
        draft.customers.push(customer);
      }

      let subtotalNgn = 0;
      const itemsToCreate: Array<{
        id: string;
        variantId: string;
        productName: string;
        colorName: string;
        sku: string;
        image: string;
        unitPriceNgn: number;
        quantity: number;
        lineTotalNgn: number;
      }> = [];

      for (const reqItem of input.items) {
        const variant = draft.variants.find((v) => v.id === reqItem.variantId);
        if (!variant) {
          throw new StoreServiceError(
            `Selected product variant (${reqItem.variantId}) does not exist.`,
            404
          );
        }
        const product = draft.products.find((p) => p.id === variant.productId);
        const inv = draft.inventories.find((i) => i.variantId === variant.id);
        const available = (inv?.quantity ?? 0) - (inv?.reserved ?? 0);

        if (available < reqItem.quantity) {
          throw new StoreServiceError(
            `Insufficient stock for ${product?.name ?? variant.sku} (${variant.colorName}). Available: ${Math.max(0, available)}.`,
            409
          );
        }

        if (inv) {
          inv.reserved += reqItem.quantity;
          inv.updatedAt = now;
        }

        const lineTotalNgn = variant.priceNgn * reqItem.quantity;
        subtotalNgn += lineTotalNgn;

        itemsToCreate.push({
          id: generateLocalId("item"),
          variantId: variant.id,
          productName: product?.name ?? "LANEEN Object",
          colorName: variant.colorName,
          sku: variant.sku,
          image: variant.images[0] ?? "",
          unitPriceNgn: variant.priceNgn,
          quantity: reqItem.quantity,
          lineTotalNgn,
        });
      }

      const shippingQuote = calculateShipping(input.shipping.state, subtotalNgn);
      const totalNgn = subtotalNgn + shippingQuote.feeNgn;
      const orderId = generateLocalId("ord");
      const orderNumber = generateOrderNumber();

      draft.orders.push({
        id: orderId,
        orderNumber,
        customerId: customer.id,
        status: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
        paymentProvider: input.paymentProvider,
        currency: "NGN",
        subtotalNgn,
        shippingFeeNgn: shippingQuote.feeNgn,
        totalNgn,
        createdAt: now,
        updatedAt: now,
      });

      const createdItems = itemsToCreate.map((li) => ({
        ...li,
        orderId,
      }));
      draft.orderItems.push(...createdItems);

      const shippingInfo = {
        id: generateLocalId("ship"),
        orderId,
        recipientName: input.customer.fullName,
        phone: input.customer.phone,
        addressLine: input.shipping.addressLine,
        city: input.shipping.city,
        state: input.shipping.state,
        deliveryInstructions: input.shipping.deliveryInstructions ?? "",
        zoneLabel: shippingQuote.zoneLabel,
        estimatedDelivery: shippingQuote.estimatedDelivery,
        trackingCode: null,
        dispatchedAt: null,
        deliveredAt: null,
        createdAt: now,
        updatedAt: now,
      };
      draft.shippingInfos.push(shippingInfo);

      return {
        orderId,
        orderNumber,
        status: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
        paymentProvider: input.paymentProvider,
        currency: "NGN",
        subtotalNgn,
        shippingFeeNgn: shippingQuote.feeNgn,
        totalNgn,
        items: createdItems,
        shippingInfo,
        createdAt: now,
      };
    });
  }

  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.upsert({
      where: { email: input.customer.email },
      update: {
        fullName: input.customer.fullName,
        phone: input.customer.phone,
      },
      create: {
        email: input.customer.email,
        fullName: input.customer.fullName,
        phone: input.customer.phone,
      },
    });

    const variantIds = input.items.map((i) => i.variantId);
    const dbVariants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: true,
        inventory: true,
      },
    });

    const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

    let subtotalNgn = 0;
    const lineItemsToCreate: Array<{
      variantId: string;
      productName: string;
      colorName: string;
      sku: string;
      image: string;
      unitPriceNgn: number;
      quantity: number;
      lineTotalNgn: number;
    }> = [];

    for (const reqItem of input.items) {
      const variant = variantMap.get(reqItem.variantId);
      if (!variant) {
        throw new StoreServiceError(
          `Selected product variant (${reqItem.variantId}) does not exist.`,
          404
        );
      }

      const available =
        (variant.inventory?.quantity ?? 0) - (variant.inventory?.reserved ?? 0);
      if (available < reqItem.quantity) {
        throw new StoreServiceError(
          `Insufficient stock for ${variant.product.name} (${variant.colorName}). Available: ${Math.max(0, available)}.`,
          409
        );
      }

      await tx.inventory.update({
        where: { variantId: variant.id },
        data: {
          reserved: { increment: reqItem.quantity },
        },
      });

      const lineTotalNgn = variant.priceNgn * reqItem.quantity;
      subtotalNgn += lineTotalNgn;

      lineItemsToCreate.push({
        variantId: variant.id,
        productName: variant.product.name,
        colorName: variant.colorName,
        sku: variant.sku,
        image: variant.images[0] ?? "",
        unitPriceNgn: variant.priceNgn,
        quantity: reqItem.quantity,
        lineTotalNgn,
      });
    }

    const shippingQuote = calculateShipping(input.shipping.state, subtotalNgn);
    const totalNgn = subtotalNgn + shippingQuote.feeNgn;
    const orderNumber = generateOrderNumber();

    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        status: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
        paymentProvider: input.paymentProvider,
        currency: "NGN",
        subtotalNgn,
        shippingFeeNgn: shippingQuote.feeNgn,
        totalNgn,
        items: {
          create: lineItemsToCreate,
        },
        shippingInfo: {
          create: {
            recipientName: input.customer.fullName,
            phone: input.customer.phone,
            addressLine: input.shipping.addressLine,
            city: input.shipping.city,
            state: input.shipping.state,
            deliveryInstructions: input.shipping.deliveryInstructions ?? "",
            zoneLabel: shippingQuote.zoneLabel,
            estimatedDelivery: shippingQuote.estimatedDelivery,
          },
        },
      },
      include: {
        items: true,
        shippingInfo: true,
      },
    });

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentProvider: order.paymentProvider,
      currency: order.currency,
      subtotalNgn: order.subtotalNgn,
      shippingFeeNgn: order.shippingFeeNgn,
      totalNgn: order.totalNgn,
      items: order.items,
      shippingInfo: order.shippingInfo,
      createdAt: order.createdAt.toISOString(),
    };
  });
}

export async function trackOrderLookup(orderNumber: string, email: string) {
  if (!isDatabaseConfigured()) {
    const store = await readLocalStore();
    const targetRef = orderNumber.trim().toUpperCase();
    const targetEmail = email.trim().toLowerCase();

    const customer = store.customers.find(
      (c) => c.email.toLowerCase() === targetEmail
    );
    const order = store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === targetRef &&
        customer &&
        o.customerId === customer.id
    );

    if (!order) {
      throw new StoreServiceError(
        "No matching order was found for that reference and email.",
        404
      );
    }

    const items = store.orderItems.filter((i) => i.orderId === order.id);
    const shipping = store.shippingInfos.find((s) => s.orderId === order.id);
    const latestPay = store.payments
      .filter((p) => p.orderId === order.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentProvider: order.paymentProvider,
      currency: order.currency,
      subtotalNgn: order.subtotalNgn,
      shippingFeeNgn: order.shippingFeeNgn,
      totalNgn: order.totalNgn,
      createdAt: order.createdAt,
      items: items.map((item) => ({
        productName: item.productName,
        colorName: item.colorName,
        sku: item.sku,
        image: item.image,
        quantity: item.quantity,
        lineTotalNgn: item.lineTotalNgn,
      })),
      shipping: shipping
        ? {
          city: shipping.city,
          state: shipping.state,
          zoneLabel: shipping.zoneLabel,
          estimatedDelivery: shipping.estimatedDelivery,
          trackingCode: shipping.trackingCode,
          dispatchedAt: shipping.dispatchedAt,
          deliveredAt: shipping.deliveredAt,
        }
        : null,
      latestPayment: latestPay
        ? {
          reference: latestPay.reference,
          provider: latestPay.provider,
          status: latestPay.status,
          currency: latestPay.currency,
          paidAt: latestPay.paidAt,
          onChainTxHash: latestPay.onChainTxHash,
          blockchainNetwork: latestPay.blockchainNetwork,
        }
        : null,
    };
  }

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: orderNumber.trim().toUpperCase(),
      customer: {
        email: email.trim().toLowerCase(),
      },
    },
    include: {
      items: true,
      shippingInfo: true,
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          reference: true,
          provider: true,
          status: true,
          currency: true,
          paidAt: true,
          onChainTxHash: true,
          blockchainNetwork: true,
        },
      },
    },
  });

  if (!order) {
    throw new StoreServiceError(
      "No matching order was found for that reference and email.",
      404
    );
  }

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentProvider: order.paymentProvider,
    currency: order.currency,
    subtotalNgn: order.subtotalNgn,
    shippingFeeNgn: order.shippingFeeNgn,
    totalNgn: order.totalNgn,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productName: item.productName,
      colorName: item.colorName,
      sku: item.sku,
      image: item.image,
      quantity: item.quantity,
      lineTotalNgn: item.lineTotalNgn,
    })),
    shipping: order.shippingInfo
      ? {
        city: order.shippingInfo.city,
        state: order.shippingInfo.state,
        zoneLabel: order.shippingInfo.zoneLabel,
        estimatedDelivery: order.shippingInfo.estimatedDelivery,
        trackingCode: order.shippingInfo.trackingCode,
        dispatchedAt: order.shippingInfo.dispatchedAt?.toISOString() ?? null,
        deliveredAt: order.shippingInfo.deliveredAt?.toISOString() ?? null,
      }
      : null,
    latestPayment: order.payments[0] ?? null,
  };
}
