import { getAuthorizedMember } from "@/lib/auth/session";
import { getAdminOverviewStats, getAdminParticipants } from "@/db/queries/cyber-warrior";
import { CyberWarriorNav, CyberWarriorTabs } from "@/components/admin/cyber-warrior/cyber-warrior-nav";
import {
  Users,
  ShieldAlert,
  Award,
  BookOpen,
  Settings,
  Activity,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Camera,
} from "lucide-react";
import Link from "next/link";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CyberWarriorAdminOverviewPage() {
  const context = await getAuthorizedMember();
  if (!context) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-8 text-center space-y-3 font-mono">
        <Lock className="h-8 w-8 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">Administrator Access Required</h2>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          Please log in with an authorized ACM BIT Mesra administrator account.
        </p>
      </div>
    );
  }

  const stats = await getAdminOverviewStats();
  const participants = await getAdminParticipants();
  const activeParticipants = participants.filter((p) => p.status === "IN_PROGRESS");

  return (
    <div className="space-y-6">
      <CyberWarriorNav />
      <CyberWarriorTabs />

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono">
        {/* Candidates Total */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>TOTAL ATTEMPTS</span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-white">{stats.totalAttempts}</div>
          <div className="text-[11px] text-zinc-400">
            {stats.inProgress} active &bull; {stats.submitted} submitted
          </div>
        </div>

        {/* Avg Score */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>AVG SCORE</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-400">
            {stats.avgScore} <span className="text-xs text-zinc-500">/ 100</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            Pass rate: <span className="text-emerald-400 font-bold">{stats.passRate}%</span>
          </div>
        </div>

        {/* Proctoring Telemetry */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>PROCTORING ALERTS</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-400">
            {stats.criticalIncidents + stats.warningIncidents}
          </div>
          <div className="text-[11px] text-zinc-400">
            {stats.criticalIncidents} critical &bull; {stats.warningIncidents} warning
          </div>
        </div>

        {/* Question Bank */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>QUESTION BANK</span>
            <BookOpen className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-white">{stats.totalQuestions}</div>
          <div className="text-[11px] text-zinc-400">
            {stats.totalSnapshots} proctoring snapshots stored
          </div>
        </div>
      </div>

      {/* Operations Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Live Participants Card */}
        <Link
          href="/admin/cyber-warrior/participants"
          className="group rounded-xl border border-zinc-800/80 bg-zinc-950/40 hover:bg-zinc-900/40 p-5 space-y-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Users className="h-4 w-4" />
            </div>
            <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Live Candidate Monitoring</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Real-time candidate telemetry, fullscreen status, camera health & answer progress.
            </p>
          </div>
          <div className="pt-2 flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{activeParticipants.length} currently taking assessment</span>
          </div>
        </Link>

        {/* Proctoring Gallery Card */}
        <Link
          href="/admin/cyber-warrior/proctoring"
          className="group rounded-xl border border-zinc-800/80 bg-zinc-950/40 hover:bg-zinc-900/40 p-5 space-y-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="h-8 w-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <Camera className="h-4 w-4" />
            </div>
            <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Proctoring Evidence Gallery</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Webcam snapshot review, chronological incident timeline & audit event logging.
            </p>
          </div>
          <div className="pt-2 text-xs font-mono text-zinc-400">
            <span>{stats.totalSnapshots} frames captured</span>
          </div>
        </Link>

        {/* Results & Grading Card */}
        <Link
          href="/admin/cyber-warrior/results"
          className="group rounded-xl border border-zinc-800/80 bg-zinc-950/40 hover:bg-zinc-900/40 p-5 space-y-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Award className="h-4 w-4" />
            </div>
            <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Subjective Grading & Results</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Evaluate subjective essays against rubrics, calculate scores & publish results.
            </p>
          </div>
          <div className="pt-2 text-xs font-mono text-zinc-400">
            <span className={stats.pendingSubjective > 0 ? "text-amber-400 font-bold" : "text-emerald-400"}>
              {stats.pendingSubjective} submissions pending evaluation
            </span>
          </div>
        </Link>
      </div>

      {/* Recent Incident Telemetry Feed */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950 p-5 space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-red-500" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Recent Proctoring Telemetry Feed
            </h3>
          </div>
          <Link
            href="/admin/cyber-warrior/proctoring"
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {stats.recentEvents.length === 0 ? (
          <div className="py-8 text-center text-zinc-600 text-xs">
            No proctoring events recorded yet.
          </div>
        ) : (
          <div className="space-y-2">
            {stats.recentEvents.slice(0, 5).map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between p-2.5 rounded bg-zinc-900/40 border border-zinc-800/60 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      evt.severity === "CRITICAL"
                        ? "bg-red-500"
                        : evt.severity === "WARNING"
                        ? "bg-amber-500"
                        : "bg-blue-500"
                    }`}
                  />
                  <span className="text-white font-bold">{evt.eventType}</span>
                  <span className="text-zinc-500">({evt.attemptId})</span>
                </div>
                <div className="text-zinc-500 text-[11px]">
                  {new Date(evt.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

