import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/session";
import { startOrCreateAttempt, getUserAttempt, getActiveExamSession } from "@/db/queries/cyber-warrior";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Authentication required to access the examination." }, { status: 401 });
    }

    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("cf-connecting-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const exam = await getActiveExamSession();
    if (!exam || exam.status !== "PUBLISHED") {
      return NextResponse.json({ error: "The examination is currently not active or published." }, { status: 403 });
    }

    // Check existing attempt
    const existing = await getUserAttempt(session.user.id, exam.id);
    if (existing && (existing.status === "SUBMITTED" || existing.status === "EXPIRED" || existing.status === "EVALUATED")) {
      return NextResponse.json({
        success: true,
        alreadySubmitted: true,
        attemptId: existing.id,
        status: existing.status,
      });
    }

    const attempt = await startOrCreateAttempt(session.user.id, exam.id, clientIp, userAgent);

    return NextResponse.json({
      success: true,
      attemptId: attempt?.id,
      startedAt: attempt?.startedAt,
      expiresAt: attempt?.expiresAt,
      totalQuestions: attempt?.questionIds?.length || 40,
      status: attempt?.status,
    });
  } catch (err: any) {
    console.error("Start exam error:", err);
    return NextResponse.json({ error: err.message || "Failed to start examination session." }, { status: 500 });
  }
}
