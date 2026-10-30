"use client";

import * as React from "react";
import Image from "next/image";
import {
  Users,
  Search,
  Maximize2,
  Camera,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  X,
  FileEdit,
} from "lucide-react";
import Link from "next/link";

interface Participant {
  attemptId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userImage: string | null;
  status: string;
  startedAt: Date | string;
  expiresAt: Date | string;
  submittedAt: Date | string | null;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  isFullscreen: boolean;
  isCameraActive: boolean;
  eventCount: number;
  snapshotCount: number;
  lastSnapshotUrl: string | null;
  lastSnapshotTime: Date | string | null;
  objectiveScore: string | null;
  totalScore: string | null;
  evaluationStatus: string;
}

interface ParticipantsTableProps {
  initialParticipants: Participant[];
}

export function ParticipantsTable({ initialParticipants }: ParticipantsTableProps) {
  const [participants, setParticipants] = React.useState<Participant[]>(initialParticipants);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [selectedSnapshot, setSelectedSnapshot] = React.useState<{
    url: string;
    name: string;
    time: string;
  } | null>(null);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const filtered = participants.filter((p) => {
    const matchesSearch =
      p.userName.toLowerCase().includes(search.toLowerCase()) ||
      p.userEmail.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/admin/cyber-warrior/participants-live");
      if (res.ok) {
        const data = await res.json();
        setParticipants(data);
      } else {
        // Fallback: reload page
        window.location.reload();
      }
    } catch {
      window.location.reload();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search candidate name or BIT Mesra email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="ALL">All Statuses ({participants.length})</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="EVALUATED">Evaluated</option>
          </select>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-mono transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Candidates Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-950">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 font-mono text-[11px] uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Candidate</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Proctoring Telemetry</th>
              <th className="px-4 py-3">Snapshot Feed</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 font-mono">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-zinc-500 text-xs">
                  No candidate attempts found matching filters.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const isOngoing = p.status === "IN_PROGRESS";
                const answeredPct = Math.round((p.answeredCount / p.totalQuestions) * 100);

                return (
                  <tr key={p.attemptId} className="hover:bg-zinc-900/30 transition-colors">
                    {/* Candidate */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300 overflow-hidden shrink-0">
                          {p.userImage ? (
                            <Image
                              src={p.userImage}
                              alt={p.userName}
                              width={32}
                              height={32}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            p.userName.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div className="font-sans font-semibold text-white text-xs">
                            {p.userName}
                          </div>
                          <div className="text-[11px] text-zinc-500">{p.userEmail}</div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      {isOngoing ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/60 text-amber-400 border border-amber-800/50">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                          IN PROGRESS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
                          <CheckCircle2 className="h-3 w-3" />
                          {p.status}
                        </span>
                      )}
                    </td>

                    {/* Progress */}
                    <td className="px-4 py-3.5">
                      <div className="space-y-1 min-w-[120px]">
                        <div className="flex justify-between text-[11px] text-zinc-400">
                          <span>{p.answeredCount} / {p.totalQuestions}</span>
                          <span className="font-bold text-white">{answeredPct}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-red-600 rounded-full transition-all duration-300"
                            style={{ width: `${answeredPct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Proctoring Telemetry */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        {/* Fullscreen */}
                        <span
                          title={p.isFullscreen ? "Fullscreen active" : "Fullscreen exited"}
                          className={`flex items-center justify-center h-6 w-6 rounded border ${
                            p.isFullscreen
                              ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/60"
                              : "bg-red-950/60 text-red-400 border-red-800/80 animate-pulse"
                          }`}
                        >
                          <Maximize2 className="h-3 w-3" />
                        </span>

                        {/* Camera */}
                        <span
                          title={p.isCameraActive ? "Camera active" : "Camera deactivated"}
                          className={`flex items-center justify-center h-6 w-6 rounded border ${
                            p.isCameraActive
                              ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/60"
                              : "bg-red-950/60 text-red-400 border-red-800/80 animate-pulse"
                          }`}
                        >
                          <Camera className="h-3 w-3" />
                        </span>

                        {/* Events Alert Count */}
                        <span
                          title={`${p.eventCount} logged proctoring events`}
                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border ${
                            p.eventCount > 5
                              ? "bg-red-950/40 text-red-400 border-red-900/60"
                              : "bg-zinc-800 text-zinc-400 border-zinc-700"
                          }`}
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          <span>{p.eventCount}</span>
                        </span>
                      </div>
                    </td>

                    {/* Snapshot Feed */}
                    <td className="px-4 py-3.5">
                      {p.lastSnapshotUrl ? (
                        <button
                          onClick={() =>
                            setSelectedSnapshot({
                              url: p.lastSnapshotUrl!,
                              name: p.userName,
                              time: p.lastSnapshotTime
                                ? new Date(p.lastSnapshotTime).toLocaleTimeString()
                                : "Recent",
                            })
                          }
                          className="group relative h-9 w-12 rounded border border-zinc-700 bg-zinc-900 overflow-hidden hover:border-red-500 transition-colors"
                        >
                          <img
                            src={p.lastSnapshotUrl}
                            alt="Proctoring feed"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Maximize2 className="h-3 w-3 text-white" />
                          </div>
                        </button>
                      ) : (
                        <span className="text-[10px] text-zinc-600">Pending</span>
                      )}
                    </td>

                    {/* Score */}
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-bold text-white">
                        {p.totalScore ? `${Number(p.totalScore)} / 100` : "—"}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Obj: {p.objectiveScore ? Number(p.objectiveScore) : 0}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/cyber-warrior/results?grade=${p.attemptId}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] border border-zinc-700 hover:text-white transition-colors"
                        >
                          <FileEdit className="h-3 w-3 text-red-400" />
                          <span>Grade</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Snapshot Preview Modal */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative max-w-xl w-full bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div>
                <h3 className="text-sm font-bold text-white">{selectedSnapshot.name}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  Captured at: {selectedSnapshot.time}
                </p>
              </div>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 bg-zinc-900/50 flex items-center justify-center min-h-[300px]">
              <img
                src={selectedSnapshot.url}
                alt="Enlarged snapshot"
                className="max-h-[450px] w-auto rounded-lg border border-zinc-800 shadow"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
