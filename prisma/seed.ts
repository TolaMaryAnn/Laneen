import { Prisma, PrismaClient } from "@prisma/client";
import { LANEEN_CATEGORIES, LANEEN_PRODUCTS } from "../src/data/catalog";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding LANEEN PostgreSQL database...");

  for (const cat of LANEEN_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        tagline: cat.tagline,
        description: cat.description,
        image: cat.image,
      },
      create: {
        slug: cat.slug,
        name: cat.name,
        tagline: cat.tagline,
        description: cat.description,
        image: cat.image,
      },
    });
  }

  const dbCategories = await prisma.category.findMany();
  const categoryBySlug = new Map(dbCategories.map((c) => [c.slug, c.id]));

  for (const prod of LANEEN_PRODUCTS) {
    const categoryId = categoryBySlug.get(prod.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug ${prod.categorySlug}`);
    }

    const specsJson = prod.specifications as unknown as Prisma.InputJsonValue;

    const upsertedProduct = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        subtitle: prod.subtitle,
        shortDescription: prod.shortDescription,
        description: prod.description,
        basePriceNgn: prod.basePriceNgn,
        isFeatured: prod.isFeatured,
        isBestSeller: prod.isBestSeller,
        isNewArrival: prod.isNewArrival,
        popularityScore: prod.popularityScore,
        releasedAt: new Date(prod.releasedAt),
        shippingNote: prod.shippingNote,
        specifications: specsJson,
        categoryId,
      },
      create: {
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
        releasedAt: new Date(prod.releasedAt),
        shippingNote: prod.shippingNote,
        specifications: specsJson,
        categoryId,
      },
    });

    for (const variant of prod.variants) {
      const upsertedVariant = await prisma.productVariant.upsert({
        where: { sku: variant.sku },
        update: {
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          priceNgn: variant.priceNgn,
          images: variant.images,
          productId: upsertedProduct.id,
        },
        create: {
          id: variant.id,
          sku: variant.sku,
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          priceNgn: variant.priceNgn,
          images: variant.images,
          productId: upsertedProduct.id,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: upsertedVariant.id },
        update: {
          quantity: variant.stock,
        },
        create: {
          variantId: upsertedVariant.id,
          quantity: variant.stock,
          lowStockThreshold: 5,
        },
      });
    }
  }

  console.log("Seed completed: categories, products, variants, and inventory populated.");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

