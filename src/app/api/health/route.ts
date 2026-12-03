import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { readLocalStore } from "@/lib/local-store";
import { listPaymentProviders } from "@/lib/payments/registry";

export async function GET() {
  const providers = listPaymentProviders();

  if (!isDatabaseConfigured()) {
    try {
      const local = await readLocalStore();
      return NextResponse.json({
        status: "ok",
        database: "local-store",
        storageMode: "local-json",
        productsCount: local.products.length,
        ordersCount: local.orders.length,
        providers,
      });
    } catch (error) {
      return NextResponse.json(
        {
          status: "degraded",
          database: "local-store-error",
          message: error instanceof Error ? error.message : "Local store error",
          providers,
        },
        { status: 500 }
      );
    }
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "connected",
      storageMode: "postgresql",
      providers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        storageMode: "postgresql",
        message: error instanceof Error ? error.message : "Connection failed",
        providers,
      },
      { status: 503 }
    );
  }
}
