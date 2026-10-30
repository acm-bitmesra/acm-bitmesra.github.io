import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/session";
import { getAttemptWithDetails, saveExamSnapshot, recordProctoringEvent } from "@/db/queries/cyber-warrior";
import { z } from "zod";

export const dynamic = "force-dynamic";

const snapshotSchema = z.object({
  attemptId: z.string().min(1),
  imageData: z.string().min(10), // Base64 Data URI
  sequenceNumber: z.number().int().nonnegative(),
  associatedEvent: z.string().optional().default("RANDOM_INTERVAL"),
});

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = snapshotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid snapshot payload.", issues: parsed.error.issues }, { status: 400 });
    }

    const attempt = await getAttemptWithDetails(parsed.data.attemptId);
    if (!attempt || attempt.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Exam is no longer in progress." }, { status: 400 });
    }

    const { imageData, sequenceNumber, associatedEvent } = parsed.data;

    // Validate image data format
    if (!imageData.startsWith("data:image/")) {
      return NextResponse.json({ error: "Invalid image format. Expected base64 data URI." }, { status: 400 });
    }

    // Measure approximate payload size
    const sizeBytes = Math.round((imageData.length * 3) / 4);
    if (sizeBytes > 1024 * 1024 * 2) {
      // 2MB ceiling
      return NextResponse.json({ error: "Snapshot size exceeds 2MB limit." }, { status: 400 });
    }

    // Secure Storage: Private Database Storage
    // We store the encrypted/base64 data URI in our PostgreSQL exam_snapshots table
    // so images NEVER leak publicly to third-party image hosts.
    await saveExamSnapshot({
      attemptId: attempt.id,
      userId: session.user.id,
      examId: attempt.examId,
      imageUrl: imageData,
      sequenceNumber,
      provider: "LOCAL_SECURE_STORAGE",
      associatedEvent,
      metadata: {
        sizeBytes,
        mimeType: imageData.split(";")[0].replace("data:", ""),
      },
    });

    // Record proctoring telemetry
    await recordProctoringEvent({
      attemptId: attempt.id,
      userId: session.user.id,
      eventType: "SNAPSHOT_CAPTURED",
      severity: "INFO",
      metadata: {
        sequenceNumber,
        associatedEvent,
        sizeBytes,
      },
    });

    return NextResponse.json({
      success: true,
      sequenceNumber,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Snapshot upload error:", err);
    return NextResponse.json({ error: err.message || "Failed to process snapshot." }, { status: 500 });
  }
}
