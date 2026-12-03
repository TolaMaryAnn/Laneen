import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleAdminApiError } from "@/lib/admin-service";
import { mutateLocalStore, readLocalStore } from "@/lib/local-store";
import { readEscrowContractStatus } from "@/lib/web3/escrow-service";
import { getResolvedWeb3Config } from "@/lib/web3/runtime-config";

const updateWeb3Schema = z.object({
  chainId: z.number().int().positive(),
  escrowAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional(),
  treasuryAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional(),
  cngnAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .or(z.literal(""))
    .optional(),
  usdcAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .or(z.literal(""))
    .optional(),
  usdtAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .or(z.literal(""))
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();
    const chainParam = new URL(request.url).searchParams.get("chainId");
    const preferredChainId = chainParam ? Number(chainParam) : undefined;
    const config = await getResolvedWeb3Config(preferredChainId);
    const local = await readLocalStore().catch(() => null);

    const status = await readEscrowContractStatus({
      chainId: config.chainId,
      contractAddress: config.escrowAddress,
      cngnOverride: config.tokens.CNGN,
      usdcOverride: config.tokens.USDC,
      usdtOverride: config.tokens.USDT,
    });

    return NextResponse.json({
      config,
      contractStatus: status,
      savedRuntimeConfig: local?.web3Config ?? null,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminSession();
    const body = await request.json();
    const parsed = updateWeb3Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid smart contract configuration values.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await mutateLocalStore((draft) => {
      draft.web3Config = {
        chainId: parsed.data.chainId,
        escrowAddress:
          parsed.data.escrowAddress || draft.web3Config?.escrowAddress,
        treasuryAddress:
          parsed.data.treasuryAddress || draft.web3Config?.treasuryAddress,
        cngnAddress:
          parsed.data.cngnAddress === ""
            ? undefined
            : parsed.data.cngnAddress || draft.web3Config?.cngnAddress,
        usdcAddress:
          parsed.data.usdcAddress === ""
            ? undefined
            : parsed.data.usdcAddress || draft.web3Config?.usdcAddress,
        usdtAddress:
          parsed.data.usdtAddress === ""
            ? undefined
            : parsed.data.usdtAddress || draft.web3Config?.usdtAddress,
        updatedAt: new Date().toISOString(),
      };
      return draft.web3Config;
    });

    return NextResponse.json({ saved: updated });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

