import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedMember } from "@/lib/auth/session";
import { updateExamSessionSettings } from "@/db/queries/cyber-warrior";
import { recordAuditEvent } from "@/lib/auth/audit";

export async function POST(req: NextRequest) {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { examId = "cyber-warrior-360-assessment", settings } = body;

    if (!settings || typeof settings !== "object") {
      return NextResponse.json({ error: "Invalid settings object" }, { status: 400 });
    }

    const result = await updateExamSessionSettings(examId, settings);

    await recordAuditEvent({
      action: "CYBER_WARRIOR_SETTINGS_UPDATED",
      memberId: authContext.member.id,
      targetType: "EXAM_SESSION",
      targetId: examId,
      details: settings,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Settings update error:", error);
    return NextResponse.json({ error: "Failed to update exam settings" }, { status: 500 });
  }
}
