import { NextResponse } from "next/server";
import { getAuthorizedMember } from "@/lib/auth/session";
import { getAdminParticipants } from "@/db/queries/cyber-warrior";

export async function GET() {
  const authContext = await getAuthorizedMember();
  if (!authContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const participants = await getAdminParticipants();
  return NextResponse.json(participants);
}

