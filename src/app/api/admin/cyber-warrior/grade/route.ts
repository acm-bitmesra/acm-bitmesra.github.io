import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedMember } from "@/lib/auth/session";
import { gradeSubjectiveAnswer, getSubjectiveSubmissionForGrading } from "@/db/queries/cyber-warrior";
import { recordAuditEvent } from "@/lib/auth/audit";

export async function GET(req: NextRequest) {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const attemptId = searchParams.get("attemptId");
  if (!attemptId) {
    return NextResponse.json({ error: "attemptId required" }, { status: 400 });
  }

  const data = await getSubjectiveSubmissionForGrading(attemptId);
  if (!data) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { attemptId, answerId, marksObtained, feedback } = body;

    if (!attemptId || !answerId || marksObtained === undefined) {
      return NextResponse.json({ error: "Missing required grading fields" }, { status: 400 });
    }

    const result = await gradeSubjectiveAnswer({
      attemptId,
      answerId,
      marksObtained: Number(marksObtained),
      feedback: feedback || "",
      evaluatorId: authContext.user.id,
    });

    await recordAuditEvent({
      action: "CYBER_WARRIOR_SUBJECTIVE_GRADED",
      memberId: authContext.member.id,
      targetType: "EXAM_ANSWER",
      targetId: answerId,
      details: { attemptId, marksObtained, feedback },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Grading error:", error);
    return NextResponse.json({ error: "Grading failed" }, { status: 500 });
  }
}
