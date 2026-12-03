import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getAllProducts,
  getProductBySlug,
  getRelatedProducts,
  getAllCategories,
  getFeaturedProducts,
  getBestSellers,
  getNewArrivals,
} from "../src/lib/catalog.js";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

describe("getAllProducts", () => {
  it("returns at least 7 products", () => {
    const products = getAllProducts();
    assert.ok(products.length >= 7, `Expected ≥7 products, got ${products.length}`);
  });

  it("every product has an id, slug, name, and categorySlug", () => {
    for (const p of getAllProducts()) {
      assert.ok(p.id && typeof p.id === "string", `Missing id on product: ${p.name}`);
      assert.ok(p.slug && typeof p.slug === "string", `Missing slug on product: ${p.name}`);
      assert.ok(p.name && typeof p.name === "string", `Missing name`);
      assert.ok(p.categorySlug && typeof p.categorySlug === "string");
    }
  });

  it("every product has at least one variant", () => {
    for (const p of getAllProducts()) {
      assert.ok(
        Array.isArray(p.variants) && p.variants.length >= 1,
        `${p.name} has no variants`
      );
    }
  });

  it("every variant has a valid hex colorHex", () => {
    for (const p of getAllProducts()) {
      for (const v of p.variants) {
        assert.ok(
          HEX_RE.test(v.colorHex),
          `${p.name} / ${v.colorName} has invalid colorHex: ${v.colorHex}`
        );
      }
    }
  });

  it("every variant has at least one image string", () => {
    for (const p of getAllProducts()) {
      for (const v of p.variants) {
        assert.ok(
          Array.isArray(v.images) && v.images.length >= 1,
          `${p.name} / ${v.colorName} has no images`
        );
        assert.ok(
          typeof v.images[0] === "string" && v.images[0].startsWith("/"),
          `${p.name} / ${v.colorName} first image is not a root-relative path`
        );
      }
    }
  });

  it("basePriceNgn is a positive integer for every product", () => {
    for (const p of getAllProducts()) {
      assert.ok(Number.isInteger(p.basePriceNgn) && p.basePriceNgn > 0);
    }
  });

  it("popularityScore is a number for every product", () => {
    for (const p of getAllProducts()) {
      assert.ok(typeof p.popularityScore === "number");
    }
  });
});

describe("getProductBySlug", () => {
  it("returns the correct product for a known slug", () => {
    const products = getAllProducts();
    const first = products[0];
    const found = getProductBySlug(first.slug);
    assert.ok(found, `No product found for slug: ${first.slug}`);
    assert.equal(found.id, first.id);
  });

  it("returns undefined for an unknown slug", () => {
    const found = getProductBySlug("non-existent-product-xyz");
    assert.equal(found, undefined);
  });

  it("finds 'monolith-dock-01' by slug", () => {
    const p = getProductBySlug("monolith-dock-01");
    assert.ok(p, "monolith-dock-01 not found");
    assert.equal(p!.slug, "monolith-dock-01");
  });
});

describe("getRelatedProducts", () => {
  it("excludes the reference product itself", () => {
    const products = getAllProducts();
    const ref = products[0];
    const related = getRelatedProducts(ref);
    assert.ok(
      !related.some((p) => p.id === ref.id),
      "Related products must not include the reference product"
    );
  });

  it("returns at most 3 products by default", () => {
    const ref = getAllProducts()[0];
    const related = getRelatedProducts(ref);
    assert.ok(related.length <= 3, `Expected ≤3 related, got ${related.length}`);
  });

  it("honours a custom limit", () => {
    const ref = getAllProducts()[0];
    const related = getRelatedProducts(ref, 2);
    assert.ok(related.length <= 2);
  });

  it("returns products for every product in the catalog", () => {
    for (const p of getAllProducts()) {
      const related = getRelatedProducts(p);
      assert.ok(Array.isArray(related));
    }
  });
});

describe("getAllCategories", () => {
  it("returns at least one category", () => {
    const cats = getAllCategories();
    assert.ok(cats.length >= 1);
  });

  it("every category has slug, name, tagline, description, and productCount", () => {
    for (const c of getAllCategories()) {
      assert.ok(c.slug && typeof c.slug === "string");
      assert.ok(c.name && typeof c.name === "string");
      assert.ok(c.tagline && typeof c.tagline === "string");
      assert.ok(c.description && typeof c.description === "string");
      assert.ok(typeof c.productCount === "number");
    }
  });
});

describe("getFeaturedProducts / getBestSellers / getNewArrivals", () => {
  it("getFeaturedProducts returns a subset of all products", () => {
    const all = getAllProducts().map((p) => p.id);
    for (const p of getFeaturedProducts()) {
      assert.ok(all.includes(p.id));
      assert.ok(p.isFeatured);
    }
  });

  it("getBestSellers returns only products with isBestSeller", () => {
    for (const p of getBestSellers()) {
      assert.ok(p.isBestSeller);
    }
  });

  it("getNewArrivals returns only products with isNewArrival", () => {
    for (const p of getNewArrivals()) {
      assert.ok(p.isNewArrival);
    }
  });
});
