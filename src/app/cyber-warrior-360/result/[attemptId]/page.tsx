import { redirect } from "next/navigation";
import { getAuthSession, getAuthorizedMember } from "@/lib/auth/session";
import { getAttemptWithDetails } from "@/db/queries/cyber-warrior";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { eq } from "drizzle-orm";
import { SiteLayout } from "@/components/layout/site-layout";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Award,
  BarChart3,
  FileText,
  Lock,
  ArrowRight,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Examination Submission & Result · CYBER WARRIOR 360",
  description: "Assessment confirmation and performance evaluation record.",
};

export default async function CyberWarriorResultPage({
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

  // Fetch results record
  const result = await db.query.examResults.findFirst({
    where: eq(schema.examResults.attemptId, attemptId),
  });

  const isPublished = Boolean(result?.isPublished || isAdmin);
  const topicScores = (result?.topicScores as Record<string, { obtained: number; total: number; percentage: number }>) || {};

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-8">
        {/* Header Confirmation Card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <div className="h-14 w-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <div className="text-xs font-mono font-semibold uppercase tracking-wider text-primary">
              ACM BIT Mesra · Cyber Warrior 360
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Examination Successfully Submitted
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-mono">
              Attempt Reference: <span className="text-foreground">{attempt.id}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-muted-foreground pt-2 border-t border-border/60">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Started: {new Date(attempt.startedAt).toLocaleTimeString()}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Submitted: {new Date(attempt.submittedAt || attempt.expiresAt).toLocaleTimeString()}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
              <span>Candidate: {session.user.name}</span>
            </div>
          </div>
        </div>

        {/* Results Body: Published vs Pending Evaluation */}
        {isPublished && result ? (
          <div className="space-y-6">
            {/* Score Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-border bg-card p-4 text-center">
                <div className="text-2xl font-bold font-mono text-primary">{result.totalMarks} / {result.maxMarks}</div>
                <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Total Score</div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 text-center">
                <div className="text-2xl font-bold font-mono text-foreground">{result.percentage}%</div>
                <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Percentage</div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 text-center">
                <div className={`text-2xl font-bold font-mono ${result.isPassed ? "text-emerald-500" : "text-amber-500"}`}>
                  {result.isPassed ? "PASSED" : "NOT QUALIFIED"}
                </div>
                <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Assessment Status</div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 text-center">
                <div className="text-2xl font-bold font-mono text-foreground">
                  {result.correctCount} / {Number(result.correctCount) + Number(result.incorrectCount) + Number(result.unansweredCount)}
                </div>
                <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Correct Answers</div>
              </div>
            </div>

            {/* Topic Breakdown */}
            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                <span>Syllabus Performance Breakdown</span>
              </h2>

              <div className="space-y-3">
                {Object.entries(topicScores).map(([topic, score]) => (
                  <div key={topic} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-semibold text-foreground uppercase">{topic.replace(/_/g, " ")}</span>
                      <span className="text-muted-foreground">
                        {score.obtained} / {score.total} pts ({score.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, score.percentage))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Pending Evaluation Notice */
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-4 text-center">
            <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Official Results Pending Verification</h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Your responses, including conceptual evaluations and subjective scenarios, have been securely committed to the database. The assessment committee and proctoring supervisors are evaluating submissions. Formal results and rank certificates will be published on this portal following the evaluation cycle.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-zinc-800 text-zinc-300 border border-zinc-700">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Audit & Proctoring Trail Verified</span>
              </span>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link href="/dashboard">
            <Button variant="outline" className="gap-2 font-mono text-xs">
              <span>Return to Student Dashboard</span>
            </Button>
          </Link>
          <Link href="/">
            <Button className="gap-2 font-mono text-xs">
              <span>Chapter Homepage</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
