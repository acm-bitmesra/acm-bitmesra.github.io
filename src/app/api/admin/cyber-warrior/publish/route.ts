import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedMember } from "@/lib/auth/session";
import { toggleExamResultsPublish } from "@/db/queries/cyber-warrior";
import { recordAuditEvent } from "@/lib/auth/audit";

export async function POST(req: NextRequest) {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { examId = "cyber-warrior-360-assessment", isPublished } = body;

    const result = await toggleExamResultsPublish(examId, Boolean(isPublished));

    await recordAuditEvent({
      action: isPublished ? "CYBER_WARRIOR_RESULTS_PUBLISHED" : "CYBER_WARRIOR_RESULTS_UNPUBLISHED",
      memberId: authContext.member.id,
      targetType: "EXAM_RESULTS",
      targetId: examId,
      details: { isPublished: Boolean(isPublished) },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Publish toggle error:", error);
    return NextResponse.json({ error: "Publish operation failed" }, { status: 500 });
  }
}
