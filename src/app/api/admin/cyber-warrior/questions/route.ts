import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedMember } from "@/lib/auth/session";
import { toggleQuestionActive, getAdminQuestionsBank } from "@/db/queries/cyber-warrior";
import { recordAuditEvent } from "@/lib/auth/audit";

export async function GET() {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const questions = await getAdminQuestionsBank();
  return NextResponse.json(questions);
}

export async function POST(req: NextRequest) {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { questionId, isActive } = body;

    if (!questionId || typeof isActive !== "boolean") {
      return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
    }

    const result = await toggleQuestionActive(questionId, isActive);

    await recordAuditEvent({
      action: "CYBER_WARRIOR_QUESTION_UPDATED",
      memberId: authContext.member.id,
      targetType: "EXAM_QUESTION",
      targetId: questionId,
      details: { isActive },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Question update error:", error);
    return NextResponse.json({ error: "Failed to update question" }, { status: 500 });
  }
}
