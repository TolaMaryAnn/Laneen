import { NextRequest, NextResponse } from "next/server";
import { generateLocalId, mutateLocalStore } from "@/lib/local-store";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      await mutateLocalStore((draft) => {
        const exists = draft.newsletterSubscribers.some(
          (s) => s.email.toLowerCase() === parsed.data.email.toLowerCase()
        );
        if (!exists) {
          draft.newsletterSubscribers.push({
            id: generateLocalId("sub"),
            email: parsed.data.email.toLowerCase(),
            createdAt: new Date().toISOString(),
          });
        }
      });

      return NextResponse.json(
        {
          subscribed: true,
          message:
            "You're on the list for studio dispatches and limited releases.",
        },
        { status: 201 }
      );
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      update: {},
      create: { email: parsed.data.email },
    });

    return NextResponse.json(
      {
        subscribed: true,
        message: "You're on the list for studio dispatches and limited releases.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process subscription right now." },
      { status: 500 }
    );
  }
}
