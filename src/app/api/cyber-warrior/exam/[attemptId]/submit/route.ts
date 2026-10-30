import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/session";
import { getAttemptWithDetails, submitExamAttempt } from "@/db/queries/cyber-warrior";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { attemptId } = await params;
    const attempt = await getAttemptWithDetails(attemptId);

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    if (attempt.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const updated = await submitExamAttempt(attemptId);

    return NextResponse.json({
      success: true,
      status: updated.status,
      submittedAt: updated.submittedAt,
      objectiveScore: updated.objectiveScore,
      totalScore: updated.totalScore,
      evaluationStatus: updated.evaluationStatus,
    });
  } catch (err: any) {
    console.error("Submit exam error:", err);
    return NextResponse.json({ error: err.message || "Failed to submit examination." }, { status: 500 });
  }
}
