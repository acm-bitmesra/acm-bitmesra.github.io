import { NextResponse } from "next/server";
import { getAuthSession, getAuthorizedMember } from "@/lib/auth/session";
import { getAttemptWithDetails, getCandidateQuestionsForAttempt } from "@/db/queries/cyber-warrior";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    const { attemptId } = await params;
    const attempt = await getAttemptWithDetails(attemptId);

    if (!attempt) {
      return NextResponse.json({ error: "Exam attempt not found." }, { status: 404 });
    }

    // Security check: Must be owner or authorized administrator
    const isAdmin = await getAuthorizedMember();
    if (attempt.userId !== session.user.id && !isAdmin) {
      return NextResponse.json({ error: "Forbidden. You do not own this examination attempt." }, { status: 403 });
    }

    // Check expiration server-authoritatively
    const now = new Date();
    const isExpired = now > new Date(attempt.expiresAt) && attempt.status === "IN_PROGRESS";

    // Fetch sanitized candidate questions
    const questions = await getCandidateQuestionsForAttempt(attempt.questionIds || []);

    // Format answers map for candidate UI
    const answersMap: Record<
      string,
      {
        response: any;
        isAnswered: boolean;
        isMarkedForReview: boolean;
        timeSpentSeconds: number;
      }
    > = {};

    for (const ans of attempt.answers || []) {
      answersMap[ans.questionId] = {
        response: ans.response,
        isAnswered: ans.isAnswered,
        isMarkedForReview: ans.isMarkedForReview,
        timeSpentSeconds: ans.timeSpentSeconds,
      };
    }

    return NextResponse.json({
      attemptId: attempt.id,
      exam: {
        id: attempt.exam?.id,
        title: attempt.exam?.title,
        durationMinutes: attempt.exam?.durationMinutes,
        totalMarks: attempt.exam?.totalMarks,
        passingMarks: attempt.exam?.passingMarks,
        fullscreenRequired: attempt.exam?.fullscreenRequired,
        webcamRequired: attempt.exam?.webcamRequired,
        snapshotIntervalMinSeconds: attempt.exam?.snapshotIntervalMinSeconds,
        snapshotIntervalMaxSeconds: attempt.exam?.snapshotIntervalMaxSeconds,
      },
      status: isExpired ? "EXPIRED" : attempt.status,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      serverTime: now.toISOString(),
      remainingSeconds: Math.max(0, Math.floor((new Date(attempt.expiresAt).getTime() - now.getTime()) / 1000)),
      questions,
      answers: answersMap,
    });
  } catch (err: any) {
    console.error("Fetch exam attempt error:", err);
    return NextResponse.json({ error: err.message || "Failed to retrieve examination." }, { status: 500 });
  }
}
