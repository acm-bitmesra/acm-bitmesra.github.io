import { redirect } from "next/navigation";
import { getAuthSession, getAuthorizedMember } from "@/lib/auth/session";
import { getAttemptWithDetails } from "@/db/queries/cyber-warrior";
import { CyberWarriorExamClient } from "./exam-client";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Examination · CYBER WARRIOR 360 | ACM BIT Mesra",
  description: "Proctored live examination session for CYBER WARRIOR 360 at BIT Mesra.",
};

export default async function CyberWarriorExamPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/cyber-warrior-360");
  }

  const { attemptId } = await params;
  const attempt = await getAttemptWithDetails(attemptId);

  if (!attempt) {
    redirect("/cyber-warrior-360");
  }

  const isAdmin = await getAuthorizedMember();
  if (attempt.userId !== session.user.id && !isAdmin) {
    redirect("/cyber-warrior-360");
  }

  // If already submitted or expired, redirect to result summary
  if (attempt.status === "SUBMITTED" || attempt.status === "EVALUATED") {
    redirect(`/cyber-warrior-360/result/${attempt.id}`);
  }

  return (
    <CyberWarriorExamClient
      attemptId={attempt.id}
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }}
    />
  );
}
