"use client";

import * as React from "react";
import {
  Award,
  Download,
  Share2,
  CheckCircle2,
  XCircle,
  FileText,
  Search,
  ExternalLink,
  ChevronRight,
  X,
  Save,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface ResultItem {
  attemptId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userImage: string | null;
  status: string;
  startedAt: Date | string;
  submittedAt: Date | string | null;
  objectiveScore: number;
  subjectiveScore: number;
  totalScore: number;
  isPassed: boolean | null;
  evaluationStatus: string;
  isPublished: boolean;
  publishedAt: Date | string | null;
  rank: number | null;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
}

interface GradingQuestion {
  questionId: string;
  answerId: string;
  type: string;
  topic: string;
  subtopic: string;
  content: string;
  codeSnippet: string | null;
  maxMarks: number;
  rubric: string | null;
  candidateResponse: string;
  assignedMarks: number;
  evaluatorFeedback: string;
  isEvaluated: boolean;
  evaluatedAt: Date | string | null;
}

interface GradingData {
  attemptId: string;
  userId: string;
  userName: string;
  userEmail: string;
  examTitle: string;
  status: string;
  evaluationStatus: string;
  objectiveScore: number;
  subjectiveScore: number;
  totalScore: number;
  passingMarks: number;
  gradingItems: GradingQuestion[];
}

interface ResultsDeskProps {
  initialResults: ResultItem[];
  defaultAttemptId?: string | null;
}

export function ResultsDesk({ initialResults, defaultAttemptId }: ResultsDeskProps) {
  const [results, setResults] = React.useState<ResultItem[]>(initialResults);
  const [search, setSearch] = React.useState("");
  const [filterEval, setFilterEval] = React.useState("ALL");
  const [isPublishing, setIsPublishing] = React.useState(false);
  const [isPublishedState, setIsPublishedState] = React.useState(
    results.some((r) => r.isPublished)
  );

  // Grading Modal State
  const [selectedAttemptId, setSelectedAttemptId] = React.useState<string | null>(
    defaultAttemptId || null
  );
  const [gradingData, setGradingData] = React.useState<GradingData | null>(null);
  const [loadingGrading, setLoadingGrading] = React.useState(false);
  const [gradingScores, setGradingScores] = React.useState<Record<string, number>>({});
  const [gradingFeedbacks, setGradingFeedbacks] = React.useState<Record<string, string>>({});
  const [savingItem, setSavingItem] = React.useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (selectedAttemptId) {
      loadGradingData(selectedAttemptId);
    }
  }, [selectedAttemptId]);

  const loadGradingData = async (attemptId: string) => {
    setLoadingGrading(true);
    try {
      const res = await fetch(`/api/admin/cyber-warrior/grade?attemptId=${attemptId}`);
      if (res.ok) {
        const data: GradingData = await res.json();
        setGradingData(data);
        const scores: Record<string, number> = {};
        const feedbacks: Record<string, string> = {};
        data.gradingItems.forEach((item) => {
          scores[item.answerId] = item.assignedMarks || 0;
          feedbacks[item.answerId] = item.evaluatorFeedback || "";
        });
        setGradingScores(scores);
        setGradingFeedbacks(feedbacks);
      }
    } catch (e) {
      console.error("Error loading grading items:", e);
    } finally {
      setLoadingGrading(false);
    }
  };

  const handleSaveGrade = async (item: GradingQuestion) => {
    if (!gradingData) return;
    setSavingItem(item.answerId);
    try {
      const marks = gradingScores[item.answerId] ?? 0;
      const feedback = gradingFeedbacks[item.answerId] ?? "";

      const res = await fetch("/api/admin/cyber-warrior/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: gradingData.attemptId,
          answerId: item.answerId,
          marksObtained: marks,
          feedback,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setSavedSuccess(item.answerId);
        setTimeout(() => setSavedSuccess(null), 2500);

        // Update local grading data
        setGradingData((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            subjectiveScore: result.subjectiveScore,
            totalScore: result.totalScore,
            evaluationStatus: result.status,
          };
        });

        // Update results row
        setResults((prev) =>
          prev.map((r) =>
            r.attemptId === gradingData.attemptId
              ? {
                  ...r,
                  subjectiveScore: result.subjectiveScore,
                  totalScore: result.totalScore,
                  isPassed: result.isPassed,
                  evaluationStatus: result.status,
                }
              : r
          )
        );
      }
    } catch (e) {
      console.error("Error saving grade:", e);
    } finally {
      setSavingItem(null);
    }
  };

  const handleTogglePublish = async () => {
    setIsPublishing(true);
    try {
      const nextState = !isPublishedState;
      const res = await fetch("/api/admin/cyber-warrior/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: "cyber-warrior-360-assessment",
          isPublished: nextState,
        }),
      });
      if (res.ok) {
        setIsPublishedState(nextState);
        setResults((prev) => prev.map((r) => ({ ...r, isPublished: nextState })));
      }
    } catch (e) {
      console.error("Error toggling publish state:", e);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Candidate Name",
      "Email",
      "Status",
      "Objective Score",
      "Subjective Score",
      "Total Score",
      "Percentage",
      "Result",
      "Evaluation Status",
      "Submitted At",
    ];

    const rows = results.map((r) => [
      `"${r.userName.replace(/"/g, '""')}"`,
      `"${r.userEmail}"`,
      r.status,
      r.objectiveScore,
      r.subjectiveScore,
      r.totalScore,
      `${r.percentage}%`,
      r.isPassed ? "PASSED" : "FAILED",
      r.evaluationStatus,
      r.submittedAt ? new Date(r.submittedAt).toISOString() : "",
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `cyber_warrior_360_results_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filtered = results.filter((r) => {
    const matchesSearch =
      r.userName.toLowerCase().includes(search.toLowerCase()) ||
      r.userEmail.toLowerCase().includes(search.toLowerCase());
    const matchesEval =
      filterEval === "ALL" ||
      (filterEval === "COMPLETED" && r.evaluationStatus === "COMPLETED") ||
      (filterEval === "PENDING" && r.evaluationStatus === "PENDING_SUBJECTIVE");
    return matchesSearch && matchesEval;
  });

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4">
        <div>
          <div className="text-xs font-mono uppercase text-zinc-400">Assessment Desk</div>
          <div className="text-lg font-bold text-white">Evaluation & Results Publishing</div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 rounded-lg text-xs font-mono transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleTogglePublish}
            disabled={isPublishing}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors ${
              isPublishedState
                ? "bg-amber-600/20 text-amber-300 border border-amber-500/40 hover:bg-amber-600/30"
                : "bg-emerald-600 hover:bg-emerald-500 text-white"
            }`}
          >
            {isPublishing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isPublishedState ? (
              <Share2 className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{isPublishedState ? "Results Published (Hide)" : "Publish Results to Students"}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            placeholder="Search candidate name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <select
          value={filterEval}
          onChange={(e) => setFilterEval(e.target.value)}
          className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
        >
          <option value="ALL">All Grading States</option>
          <option value="PENDING">Pending Subjective Grading</option>
          <option value="COMPLETED">Fully Graded</option>
        </select>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-950">
        <table className="w-full text-left text-xs font-mono">
          <thead className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 text-[11px] uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Candidate</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Objective (86)</th>
              <th className="px-4 py-3">Subjective (14)</th>
              <th className="px-4 py-3">Total (100)</th>
              <th className="px-4 py-3">Outcome</th>
              <th className="px-4 py-3">Grading State</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-zinc-500 text-xs">
                  No submissions recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const isFullyEvaluated = r.evaluationStatus === "COMPLETED";

                return (
                  <tr key={r.attemptId} className="hover:bg-zinc-900/30 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-sans font-semibold text-white text-xs">{r.userName}</div>
                      <div className="text-[11px] text-zinc-500">{r.userEmail}</div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                        {r.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-zinc-300 font-bold">
                      {r.objectiveScore} / 86
                    </td>

                    <td className="px-4 py-3.5 text-amber-400 font-bold">
                      {r.subjectiveScore} / 14
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="text-white font-bold text-sm">{r.totalScore}</span>
                      <span className="text-zinc-500 text-[11px]"> / 100</span>
                    </td>

                    <td className="px-4 py-3.5">
                      {r.isPassed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          PASSED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-800/60">
                          <XCircle className="h-2.5 w-2.5" />
                          FAILED
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      {isFullyEvaluated ? (
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          EVALUATED
                        </span>
                      ) : (
                        <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          PENDING
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => setSelectedAttemptId(r.attemptId)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-red-600/10 hover:bg-red-600/20 text-[#E31B23] hover:text-red-400 border border-red-500/30 rounded text-xs transition-colors font-medium"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Grade Subjective</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Subjective Grading Drawer / Modal */}
      {selectedAttemptId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative max-w-4xl w-full max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/40">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">Subjective Grading Console</h3>
                  {gradingData?.evaluationStatus === "COMPLETED" ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                      ALL GRADED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/60 text-amber-400 border border-amber-800/60">
                      NEEDS GRADING
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 font-mono">
                  Candidate: <span className="text-white font-semibold">{gradingData?.userName}</span> ({gradingData?.userEmail})
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right font-mono text-xs">
                  <div className="text-zinc-500 text-[10px]">CURRENT TOTAL</div>
                  <div className="text-base font-bold text-white">
                    {gradingData?.totalScore} <span className="text-zinc-500 text-xs">/ 100</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAttemptId(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6">
              {loadingGrading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-400 font-mono text-xs">
                  <Loader2 className="h-6 w-6 animate-spin text-red-500" />
                  <span>Loading candidate&apos;s written responses & ACM evaluation rubrics...</span>
                </div>
              ) : !gradingData || gradingData.gradingItems.length === 0 ? (
                <div className="py-12 text-center text-zinc-500 font-mono text-xs">
                  No subjective questions found in this candidate&apos;s exam session.
                </div>
              ) : (
                gradingData.gradingItems.map((item, idx) => {
                  const currentScore = gradingScores[item.answerId] ?? 0;
                  const currentFeedback = gradingFeedbacks[item.answerId] ?? "";
                  const isSaving = savingItem === item.answerId;
                  const isSuccess = savedSuccess === item.answerId;

                  return (
                    <div
                      key={item.answerId}
                      className="border border-zinc-800 rounded-xl bg-zinc-900/30 p-5 space-y-4"
                    >
                      {/* Question Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-[#E31B23]">
                              QUESTION {idx + 1}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                              {item.type}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-400">
                              {item.topic} &bull; {item.subtopic}
                            </span>
                          </div>
                          <p className="text-sm text-white font-medium">{item.content}</p>
                          {item.codeSnippet && (
                            <pre className="text-xs font-mono bg-zinc-950 p-2.5 rounded-lg border border-zinc-800 text-zinc-300 overflow-x-auto">
                              {item.codeSnippet}
                            </pre>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span className="px-2 py-1 rounded bg-zinc-800 text-xs font-mono font-bold text-white">
                            Max {item.maxMarks} Marks
                          </span>
                        </div>
                      </div>

                      {/* Official Evaluation Rubric */}
                      {item.rubric && (
                        <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-lg space-y-1">
                          <div className="text-[11px] font-mono font-bold text-red-400 uppercase tracking-wide">
                            Official ACM Evaluation Rubric
                          </div>
                          <p className="text-xs text-zinc-300 font-mono whitespace-pre-line">
                            {item.rubric}
                          </p>
                        </div>
                      )}

                      {/* Candidate Submitted Response */}
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono font-bold text-zinc-400 uppercase">
                          Candidate Submitted Response:
                        </div>
                        <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-200 whitespace-pre-wrap">
                          {item.candidateResponse || (
                            <span className="italic text-zinc-600">Candidate left this answer blank.</span>
                          )}
                        </div>
                      </div>

                      {/* Evaluator Controls */}
                      <div className="pt-2 border-t border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono">
                        <div className="flex items-center gap-3">
                          <label className="text-xs text-zinc-300 font-semibold">
                            Marks Awarded (0 – {item.maxMarks}):
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={item.maxMarks}
                            step="0.5"
                            value={currentScore}
                            onChange={(e) =>
                              setGradingScores((prev) => ({
                                ...prev,
                                [item.answerId]: Math.min(
                                  item.maxMarks,
                                  Math.max(0, Number(e.target.value))
                                ),
                              }))
                            }
                            className="w-20 px-2.5 py-1.5 bg-zinc-950 border border-zinc-700 rounded-lg text-xs font-bold text-white focus:outline-none focus:border-red-500"
                          />
                        </div>

                        <div className="flex-1 w-full sm:w-auto">
                          <input
                            type="text"
                            placeholder="Evaluator feedback comments..."
                            value={currentFeedback}
                            onChange={(e) =>
                              setGradingFeedbacks((prev) => ({
                                ...prev,
                                [item.answerId]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
                          />
                        </div>

                        <button
                          onClick={() => handleSaveGrade(item)}
                          disabled={isSaving}
                          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                            isSuccess
                              ? "bg-emerald-600 text-white"
                              : "bg-[#E31B23] hover:bg-red-700 text-white"
                          }`}
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isSuccess ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          <span>{isSuccess ? "Saved!" : "Save Mark"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-900/40 flex items-center justify-between font-mono text-xs text-zinc-400">
              <span>
                Changes automatically recalculate total attempt scores and pass/fail thresholds.
              </span>
              <button
                onClick={() => setSelectedAttemptId(null)}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
