import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { LANEEN_CATEGORIES, LANEEN_PRODUCTS } from "@/data/catalog";
import type { ProductSpecification } from "@/types/store";

export interface LocalCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalProduct {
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
  popularityScore: number;
  releasedAt: string;
  shippingNote: string;
  specifications: ProductSpecification[];
  categoryId: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalVariant {
  id: string;
  sku: string;
  colorName: string;
  colorHex: string;
  priceNgn: number;
  images: string[];
  productId: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalInventory {
  id: string;
  variantId: string;
  quantity: number;
  reserved: number;
  lowStockThreshold: number;
  updatedAt: string;
}

export interface LocalCustomer {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string;
  currency: string;
  subtotalNgn: number;
  shippingFeeNgn: number;
  totalNgn: number;
  createdAt: string;
  updatedAt: string;
}

export interface LocalOrderItem {
  id: string;
  orderId: string;
  variantId: string;
  productName: string;
  colorName: string;
  sku: string;
  image: string;
  unitPriceNgn: number;
  quantity: number;
  lineTotalNgn: number;
}

export interface LocalShippingInfo {
  id: string;
  orderId: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  deliveryInstructions: string;
  zoneLabel: string;
  estimatedDelivery: string;
  trackingCode: string | null;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalPayment {
  id: string;
  orderId: string;
  provider: string;
  status: string;
  currency: string;
  amountNgn: number;
  settledAmount: string | null;
  reference: string;
  providerReference: string | null;
  authorizationUrl: string | null;
  channel: string | null;
  paidAt: string | null;
  blockchainNetwork: string | null;
  walletAddress: string | null;
  onChainTxHash: string | null;
  smartContractRef: string | null;
  metadata: Record<string, unknown> | null;
  webhookEvents: Array<{ event: string; receivedAt: string }> | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface LocalWeb3Config {
  chainId?: number;
  escrowAddress?: string;
  treasuryAddress?: string;
  cngnAddress?: string;
  usdcAddress?: string;
  usdtAddress?: string;
  updatedAt?: string;
}

export interface LocalStoreState {
  version: number;
  categories: LocalCategory[];
  products: LocalProduct[];
  variants: LocalVariant[];
  inventories: LocalInventory[];
  customers: LocalCustomer[];
  orders: LocalOrder[];
  orderItems: LocalOrderItem[];
  shippingInfos: LocalShippingInfo[];
  payments: LocalPayment[];
  newsletterSubscribers: LocalSubscriber[];
  web3Config?: LocalWeb3Config;
}

export function generateLocalId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function buildSeedState(): LocalStoreState {
  const now = new Date().toISOString();
  const categories: LocalCategory[] = LANEEN_CATEGORIES.map((c) => ({
    id: `cat_${c.slug}`,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    description: c.description,
    image: c.image,
    createdAt: now,
    updatedAt: now,
  }));

  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const products: LocalProduct[] = [];
  const variants: LocalVariant[] = [];
  const inventories: LocalInventory[] = [];

  for (const prod of LANEEN_PRODUCTS) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug) ?? categories[0].id;
    products.push({
      id: prod.id,
      slug: prod.slug,
      name: prod.name,
      subtitle: prod.subtitle,
      shortDescription: prod.shortDescription,
      description: prod.description,
      basePriceNgn: prod.basePriceNgn,
      isFeatured: prod.isFeatured,
      isBestSeller: prod.isBestSeller,
      isNewArrival: prod.isNewArrival,
      popularityScore: prod.popularityScore,
      releasedAt: new Date(prod.releasedAt).toISOString(),
      shippingNote: prod.shippingNote,
      specifications: prod.specifications,
      categoryId,
      createdAt: now,
      updatedAt: now,
    });

    for (const v of prod.variants) {
      variants.push({
        id: v.id,
        sku: v.sku,
        colorName: v.colorName,
        colorHex: v.colorHex,
        priceNgn: v.priceNgn,
        images: v.images,
        productId: prod.id,
        createdAt: now,
        updatedAt: now,
      });

      inventories.push({
        id: `inv_${v.id}`,
        variantId: v.id,
        quantity: v.stock,
        reserved: 0,
        lowStockThreshold: 5,
        updatedAt: now,
      });
    }
  }

  return {
    version: 1,
    categories,
    products,
    variants,
    inventories,
    customers: [],
    orders: [],
    orderItems: [],
    shippingInfos: [],
    payments: [],
    newsletterSubscribers: [],
  };
}

let writeQueue: Promise<unknown> = Promise.resolve();

function resolveStorePaths(): string[] {
  if (process.env.LANEEN_STORE_FILE?.trim()) {
    return [process.env.LANEEN_STORE_FILE.trim()];
  }
  return [
    path.join(process.cwd(), ".data", "laneen-store.json"),
    path.join(os.tmpdir(), "laneen-store.json"),
  ];
}

async function readStoreFromDisk(): Promise<LocalStoreState> {
  for (const filePath of resolveStorePaths()) {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw) as LocalStoreState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
        return parsed;
      }
    } catch {
      // try next path or seed fresh
    }
  }

  const seeded = buildSeedState();
  await persistStoreToDisk(seeded);
  return seeded;
}

async function persistStoreToDisk(state: LocalStoreState): Promise<void> {
  const payload = JSON.stringify(state, null, 2);
  let lastError: unknown = null;

  for (const filePath of resolveStorePaths()) {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      const tmp = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
      await fs.writeFile(tmp, payload, "utf8");
      await fs.rename(tmp, filePath);
      return;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error("Unable to persist LANEEN local data store.");
}

export async function readLocalStore(): Promise<LocalStoreState> {
  const task = writeQueue.then(() => readStoreFromDisk());
  writeQueue = task.catch(() => {});
  return task;
}

export async function mutateLocalStore<T>(
  mutator: (draft: LocalStoreState) => Promise<T> | T
): Promise<T> {
  const task = writeQueue.then(async () => {
    const current = await readStoreFromDisk();
    const draft = structuredClone(current);
    const result = await mutator(draft);
    await persistStoreToDisk(draft);
    return result;
  });
  writeQueue = task.catch(() => {});
  return task;
}
