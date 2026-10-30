import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/session";
import { getAttemptWithDetails, saveCandidateAnswer } from "@/db/queries/cyber-warrior";
import { z } from "zod";

export const dynamic = "force-dynamic";

const saveSchema = z.object({
  questionId: z.string().min(1),
  response: z.any(),
  isMarkedForReview: z.boolean().optional(),
  timeSpentSeconds: z.number().int().nonnegative().optional(),
});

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

    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: `Cannot save answer. Exam is ${attempt.status}.` }, { status: 400 });
    }

    // Check expiration
    if (new Date() > new Date(attempt.expiresAt)) {
      return NextResponse.json({ error: "Exam time has expired. Submission is required." }, { status: 400 });
    }

    const body = await req.json();
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload format.", issues: parsed.error.issues }, { status: 400 });
    }

    // Verify question is part of this attempt
    if (!attempt.questionIds.includes(parsed.data.questionId)) {
      return NextResponse.json({ error: "Question does not belong to this attempt." }, { status: 400 });
    }

    const result = await saveCandidateAnswer({
      attemptId,
      questionId: parsed.data.questionId,
      response: parsed.data.response,
      isMarkedForReview: parsed.data.isMarkedForReview,
      timeSpentSeconds: parsed.data.timeSpentSeconds || 0,
    });

    return NextResponse.json({
      success: true,
      questionId: parsed.data.questionId,
      isAnswered: result.isAnswered,
      savedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Save answer error:", err);
    return NextResponse.json({ error: err.message || "Failed to save answer." }, { status: 500 });
  }
}
