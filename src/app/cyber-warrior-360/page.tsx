import { getAuthSession } from "@/lib/auth/session";
import { getActiveExamSession, getUserAttempt } from "@/db/queries/cyber-warrior";
import { CyberWarriorOnboardingClient } from "./onboarding-client";
import { SiteLayout } from "@/components/layout/site-layout";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CYBER WARRIOR 360 – Advanced Online Assessment | ACM BIT Mesra",
  description:
    "Official proctored examination and skills assessment platform for CYBER WARRIOR 360 participants at Birla Institute of Technology, Mesra.",
};

export default async function CyberWarriorLandingPage() {
  const session = await getAuthSession();
  const exam = await getActiveExamSession();
  const attempt = session?.user?.id && exam ? await getUserAttempt(session.user.id, exam.id) : null;

  return (
    <SiteLayout>
      <div className="relative min-h-[calc(100vh-4rem)] bg-gradient-to-b from-background via-background/95 to-muted/20 py-12 px-4 sm:px-6 lg:px-8">
        <CyberWarriorOnboardingClient
          sessionUser={
            session?.user
              ? {
                  id: session.user.id,
                  name: session.user.name,
                  email: session.user.email,
                  image: session.user.image,
                }
              : null
          }
          exam={{
            id: exam?.id || "cyber-warrior-360-assessment",
            title: exam?.title || "CYBER WARRIOR 360 – CYBERSECURITY ASSESSMENT",
            description: exam?.description || "Comprehensive cybersecurity evaluation platform.",
            durationMinutes: exam?.durationMinutes || 90,
            totalMarks: exam?.totalMarks || 100,
            passingMarks: exam?.passingMarks || 40,
            status: exam?.status || "PUBLISHED",
            fullscreenRequired: exam?.fullscreenRequired ?? true,
            webcamRequired: exam?.webcamRequired ?? true,
          }}
          existingAttempt={
            attempt
              ? {
                  id: attempt.id,
                  status: attempt.status,
                  startedAt: attempt.startedAt.toISOString(),
                  expiresAt: attempt.expiresAt.toISOString(),
                  submittedAt: attempt.submittedAt?.toISOString() || null,
                }
              : null
          }
        />
      </div>
    </SiteLayout>
  );
}
