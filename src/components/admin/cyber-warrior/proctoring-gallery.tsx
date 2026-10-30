"use client";

import * as React from "react";
import {
  ShieldAlert,
  Camera,
  Maximize2,
  AlertTriangle,
  Clock,
  Filter,
  X,
  Search,
} from "lucide-react";

interface SnapshotItem {
  id: string;
  attemptId: string;
  userId: string;
  userName: string;
  userEmail: string;
  imageUrl: string;
  captureTimestamp: Date | string;
  sequenceNumber: number;
  associatedEvent: string;
}

interface EventItem {
  id: string;
  attemptId: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventType: string;
  severity: string;
  timestamp: Date | string;
  metadata: Record<string, unknown> | null;
}

interface ProctoringGalleryProps {
  initialSnapshots: SnapshotItem[];
  initialEvents: EventItem[];
}

export function ProctoringGallery({ initialSnapshots, initialEvents }: ProctoringGalleryProps) {
  const [activeTab, setActiveTab] = React.useState<"snapshots" | "timeline">("snapshots");
  const [search, setSearch] = React.useState("");
  const [severityFilter, setSeverityFilter] = React.useState("ALL");
  const [selectedSnapshot, setSelectedSnapshot] = React.useState<SnapshotItem | null>(null);

  const filteredSnapshots = initialSnapshots.filter((s) => {
    return (
      s.userName.toLowerCase().includes(search.toLowerCase()) ||
      s.userEmail.toLowerCase().includes(search.toLowerCase())
    );
  });

  const filteredEvents = initialEvents.filter((e) => {
    const matchesSearch =
      e.userName.toLowerCase().includes(search.toLowerCase()) ||
      e.userEmail.toLowerCase().includes(search.toLowerCase()) ||
      e.eventType.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity = severityFilter === "ALL" || e.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="space-y-6">
      {/* Top Filter and Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("snapshots")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors ${
              activeTab === "snapshots"
                ? "bg-[#E31B23] text-white"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Snapshots ({initialSnapshots.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("timeline")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors ${
              activeTab === "timeline"
                ? "bg-[#E31B23] text-white"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Incident Timeline ({initialEvents.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          {activeTab === "timeline" && (
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warning</option>
              <option value="INFO">Info</option>
            </select>
          )}
        </div>
      </div>

      {/* Snapshots Grid */}
      {activeTab === "snapshots" && (
        <div>
          {filteredSnapshots.length === 0 ? (
            <div className="text-center py-16 border border-zinc-800/80 rounded-xl bg-zinc-950/40 text-zinc-500 text-xs font-mono">
              No webcam proctoring snapshots found matching your criteria.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {filteredSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  onClick={() => setSelectedSnapshot(snap)}
                  className="group cursor-pointer rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:border-red-500/60 overflow-hidden transition-all duration-200"
                >
                  <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                    <img
                      src={snap.imageUrl}
                      alt={snap.userName}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/60 backdrop-blur-sm text-zinc-300">
                      #{snap.sequenceNumber}
                    </div>
                  </div>
                  <div className="p-2 space-y-0.5 font-mono">
                    <div className="text-[11px] font-semibold text-white truncate font-sans">
                      {snap.userName}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {snap.userEmail}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-zinc-500 pt-1">
                      <span>{new Date(snap.captureTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      <span className="text-red-400/80">{snap.associatedEvent}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Incident Timeline */}
      {activeTab === "timeline" && (
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950 overflow-hidden">
          <div className="divide-y divide-zinc-800/60">
            {filteredEvents.length === 0 ? (
              <div className="text-center py-12 text-zinc-500 text-xs font-mono">
                No proctoring events logged matching your criteria.
              </div>
            ) : (
              filteredEvents.map((evt) => {
                const isCrit = evt.severity === "CRITICAL";
                const isWarn = evt.severity === "WARNING";

                return (
                  <div
                    key={evt.id}
                    className="p-3.5 hover:bg-zinc-900/40 transition-colors flex items-start justify-between gap-4 font-mono text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 h-6 w-6 rounded flex items-center justify-center shrink-0 border ${
                          isCrit
                            ? "bg-red-950/60 text-red-400 border-red-800/80"
                            : isWarn
                            ? "bg-amber-950/60 text-amber-400 border-amber-800/80"
                            : "bg-blue-950/60 text-blue-400 border-blue-800/80"
                        }`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-sans font-semibold text-white">
                            {evt.userName}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            ({evt.userEmail})
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider border ${
                              isCrit
                                ? "bg-red-950/80 text-red-300 border-red-800"
                                : isWarn
                                ? "bg-amber-950/80 text-amber-300 border-amber-800"
                                : "bg-zinc-800 text-zinc-400 border-zinc-700"
                            }`}
                          >
                            {evt.severity}
                          </span>
                        </div>

                        <div className="text-zinc-300 text-[11px]">
                          Event: <span className="text-red-400 font-bold">{evt.eventType}</span>
                        </div>

                        {evt.metadata && Object.keys(evt.metadata).length > 0 && (
                          <pre className="text-[10px] text-zinc-500 bg-zinc-900/60 p-1.5 rounded border border-zinc-800 max-w-xl overflow-x-auto">
                            {JSON.stringify(evt.metadata, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>

                    <div className="text-right text-[10px] text-zinc-500 shrink-0">
                      <div>{new Date(evt.timestamp).toLocaleTimeString()}</div>
                      <div>{new Date(evt.timestamp).toLocaleDateString()}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Snapshot Preview Modal */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative max-w-2xl w-full bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div>
                <h3 className="text-sm font-bold text-white">{selectedSnapshot.userName}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {selectedSnapshot.userEmail} &bull; Frame #{selectedSnapshot.sequenceNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 bg-zinc-900/50 flex items-center justify-center min-h-[350px]">
              <img
                src={selectedSnapshot.imageUrl}
                alt="Enlarged snapshot"
                className="max-h-[500px] w-auto rounded-lg border border-zinc-800 shadow"
              />
            </div>
            <div className="p-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-400">
              <span>Timestamp: {new Date(selectedSnapshot.captureTimestamp).toLocaleString()}</span>
              <span>Trigger: {selectedSnapshot.associatedEvent}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
