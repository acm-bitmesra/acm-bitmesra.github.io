import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/session";
import { getAttemptWithDetails, recordProctoringEvent } from "@/db/queries/cyber-warrior";
import { z } from "zod";

export const dynamic = "force-dynamic";

const eventSchema = z.object({
  attemptId: z.string().min(1),
  eventType: z.enum([
    "CAMERA_CONSENT",
    "CAMERA_ACTIVATED",
    "CAMERA_DEACTIVATED",
    "FULLSCREEN_ENTER",
    "FULLSCREEN_EXIT",
    "VISIBILITY_HIDDEN",
    "VISIBILITY_VISIBLE",
    "WINDOW_BLUR",
    "WINDOW_FOCUS",
    "PAGE_HIDE",
    "NETWORK_OFFLINE",
    "NETWORK_ONLINE",
    "SNAPSHOT_CAPTURED",
    "ANSWER_SAVED",
  ]),
  severity: z.enum(["INFO", "WARNING", "CRITICAL"]).optional().default("INFO"),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event data.", issues: parsed.error.issues }, { status: 400 });
    }

    const attempt = await getAttemptWithDetails(parsed.data.attemptId);
    if (!attempt || attempt.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    await recordProctoringEvent({
      attemptId: parsed.data.attemptId,
      userId: session.user.id,
      eventType: parsed.data.eventType,
      severity: parsed.data.severity,
      metadata: parsed.data.metadata,
    });

    return NextResponse.json({ success: true, timestamp: new Date().toISOString() });
  } catch (err: any) {
    console.error("Proctoring event error:", err);
    return NextResponse.json({ error: err.message || "Failed to record event." }, { status: 500 });
  }
}
