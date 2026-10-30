"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Clock,
  Camera,
  Maximize2,
  Wifi,
  WifiOff,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  Send,
  CheckCircle2,
  HelpCircle,
  Eye,
  Terminal,
  FileText,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface CandidateQuestion {
  id: string;
  topic: string;
  subtopic: string;
  type: string;
  difficulty: string;
  content: string;
  codeSnippet: string | null;
  options: any;
  marks: number;
  negativeMarks: string;
  isConceptual: boolean;
}

interface AnswerState {
  response: any;
  isAnswered: boolean;
  isMarkedForReview: boolean;
  timeSpentSeconds: number;
}

interface ExamClientProps {
  attemptId: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

export function CyberWarriorExamClient({ attemptId, user }: ExamClientProps) {
  const router = useRouter();

  // Core Data
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<CandidateQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Timer & Expiry
  const [remainingSeconds, setRemainingSeconds] = useState<number>(5400); // 90 min default
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Proctoring States
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"IDLE" | "SAVING" | "SAVED" | "ERROR">("SAVED");

  // DOM References
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const snapshotSeqRef = useRef<number>(1);
  const snapshotTimerRef = useRef<NodeJS.Timeout | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Fetch Exam Data on Mount
  useEffect(() => {
    let mounted = true;

    async function loadExam() {
      try {
        const res = await fetch(`/api/cyber-warrior/exam/${attemptId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load examination.");

        if (data.status === "SUBMITTED" || data.status === "EVALUATED") {
          router.replace(`/cyber-warrior-360/result/${attemptId}`);
          return;
        }

        if (mounted) {
          setExam(data.exam);
          setQuestions(data.questions);
          setAnswers(data.answers || {});
          setRemainingSeconds(data.remainingSeconds);
          setIsLoading(false);
        }
      } catch (err: any) {
        if (mounted) {
          setFetchError(err.message || "Failed to load examination.");
          setIsLoading(false);
        }
      }
    }

    loadExam();
    return () => {
      mounted = false;
    };
  }, [attemptId, router]);

  // 2. Server-Authoritative Countdown Timer
  useEffect(() => {
    if (isLoading || isSubmitting) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit("TIMER_EXPIRED");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLoading, isSubmitting]);

  // 3. Proctoring: Initialize Webcam Stream & Capture Routine
  useEffect(() => {
    if (isLoading) return;

    let localStream: MediaStream | null = null;

    async function startCamera() {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: false,
        });
        streamRef.current = localStream;
        if (videoRef.current) {
          videoRef.current.srcObject = localStream;
          videoRef.current.play();
        }
        setCameraActive(true);

        sendProctoringEvent("CAMERA_ACTIVATED", "INFO");
        scheduleNextSnapshot();
      } catch (err) {
        console.warn("Camera could not be activated:", err);
        setCameraActive(false);
        sendProctoringEvent("CAMERA_DEACTIVATED", "WARNING", { error: String(err) });
      }
    }

    startCamera();

    return () => {
      if (snapshotTimerRef.current) clearTimeout(snapshotTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isLoading]);

  // Randomized snapshot interval: 3 to 6 minutes (180s - 360s)
  function scheduleNextSnapshot() {
    const minMs = (exam?.snapshotIntervalMinSeconds || 180) * 1000;
    const maxMs = (exam?.snapshotIntervalMaxSeconds || 360) * 1000;
    const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

    snapshotTimerRef.current = setTimeout(() => {
      captureAndUploadSnapshot("RANDOM_INTERVAL");
      scheduleNextSnapshot();
    }, delay);
  }

  // Capture still from video stream
  const captureAndUploadSnapshot = useCallback(
    async (eventTrigger = "RANDOM_INTERVAL") => {
      if (!videoRef.current || !canvasRef.current || !cameraActive) return;

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = 320;
        canvas.height = 240;
        ctx.drawImage(video, 0, 0, 320, 240);

        // Compress to low-size JPEG data URL (approx 10-15KB)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
        const seq = snapshotSeqRef.current++;

        await fetch("/api/cyber-warrior/proctoring/snapshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId,
            imageData: dataUrl,
            sequenceNumber: seq,
            associatedEvent: eventTrigger,
          }),
        });
      } catch (err) {
        console.warn("Snapshot capture failed:", err);
      }
    },
    [attemptId, cameraActive]
  );

  // 4. Proctoring: Fullscreen & Tab Focus Listeners
  useEffect(() => {
    function handleFullscreenChange() {
      const inFullscreen = Boolean(document.fullscreenElement);
      setIsFullscreen(inFullscreen);

      if (!inFullscreen) {
        setFullscreenWarning(true);
        sendProctoringEvent("FULLSCREEN_EXIT", "WARNING");
        captureAndUploadSnapshot("FULLSCREEN_EXIT");
      } else {
        setFullscreenWarning(false);
        sendProctoringEvent("FULLSCREEN_ENTER", "INFO");
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        sendProctoringEvent("VISIBILITY_HIDDEN", "WARNING");
      } else {
        sendProctoringEvent("VISIBILITY_VISIBLE", "INFO");
      }
    }

    function handleWindowBlur() {
      sendProctoringEvent("WINDOW_BLUR", "WARNING");
    }

    function handleWindowFocus() {
      sendProctoringEvent("WINDOW_FOCUS", "INFO");
    }

    function handleOnline() {
      setIsOnline(true);
      sendProctoringEvent("NETWORK_ONLINE", "INFO");
    }

    function handleOffline() {
      setIsOnline(false);
      sendProctoringEvent("NETWORK_OFFLINE", "WARNING");
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [captureAndUploadSnapshot]);

  // Helper: Send proctoring event
  async function sendProctoringEvent(
    eventType: string,
    severity: "INFO" | "WARNING" | "CRITICAL",
    metadata?: Record<string, unknown>
  ) {
    try {
      await fetch("/api/cyber-warrior/proctoring/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          eventType,
          severity,
          metadata: {
            ...metadata,
            clientTimestamp: new Date().toISOString(),
          },
        }),
      });
    } catch (e) {
      console.warn("Could not record proctoring telemetry:", e);
    }
  }

  // 5. Answer Auto-Save with Debouncing
  const currentQ = questions[currentIndex];
  const currentAnswer = currentQ ? answers[currentQ.id] : null;

  function updateAnswer(newResponse: any) {
    if (!currentQ) return;

    const hasValue =
      newResponse !== null &&
      newResponse !== undefined &&
      newResponse !== "" &&
      (!Array.isArray(newResponse) || newResponse.length > 0) &&
      (typeof newResponse !== "object" || Object.keys(newResponse).length > 0);

    const updated: AnswerState = {
      response: newResponse,
      isAnswered: hasValue,
      isMarkedForReview: currentAnswer?.isMarkedForReview || false,
      timeSpentSeconds: (currentAnswer?.timeSpentSeconds || 0) + 1,
    };

    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: updated,
    }));

    setSaveStatus("SAVING");

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      persistAnswerToServer(currentQ.id, newResponse, updated.isMarkedForReview);
    }, 600);
  }

  function toggleMarkForReview() {
    if (!currentQ) return;
    const isMarked = !currentAnswer?.isMarkedForReview;

    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        response: currentAnswer?.response ?? null,
        isAnswered: currentAnswer?.isAnswered ?? false,
        isMarkedForReview: isMarked,
        timeSpentSeconds: currentAnswer?.timeSpentSeconds || 0,
      },
    }));

    persistAnswerToServer(currentQ.id, currentAnswer?.response ?? null, isMarked);
  }

  function clearResponse() {
    if (!currentQ) return;
    updateAnswer(null);
  }

  async function persistAnswerToServer(qId: string, response: any, isMarkedForReview: boolean) {
    try {
      const res = await fetch(`/api/cyber-warrior/exam/${attemptId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: qId,
          response,
          isMarkedForReview,
        }),
      });

      if (res.ok) {
        setSaveStatus("SAVED");
      } else {
        setSaveStatus("ERROR");
      }
    } catch {
      setSaveStatus("ERROR");
    }
  }

  // 6. Examination Submission
  async function handleSubmitExam() {
    setIsSubmitting(true);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const res = await fetch(`/api/cyber-warrior/exam/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit examination.");
      }

      // Exit fullscreen and navigate to results
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }

      router.push(`/cyber-warrior-360/result/${attemptId}`);
    } catch (err: any) {
      alert(err.message || "Failed to submit examination.");
      setIsSubmitting(false);
    }
  }

  async function handleAutoSubmit(reason = "TIMEOUT") {
    sendProctoringEvent("AUTO_SUBMIT", "INFO", { reason });
    await handleSubmitExam();
  }

  // Calculate question navigator stats
  const totalQuestions = questions.length;
  let answeredCount = 0;
  let markedCount = 0;
  let answeredAndMarkedCount = 0;

  for (const q of questions) {
    const a = answers[q.id];
    if (a?.isAnswered && a?.isMarkedForReview) {
      answeredAndMarkedCount++;
    } else if (a?.isAnswered) {
      answeredCount++;
    } else if (a?.isMarkedForReview) {
      markedCount++;
    }
  }

  const unansweredCount = totalQuestions - answeredCount - answeredAndMarkedCount;

  // Format time (HH:MM:SS)
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;
  const timeFormatted = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const isTimeCritical = remainingSeconds <= 300; // < 5 mins

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
          Loading Examination Paper & Synchronizing Server Time...
        </p>
      </div>
    );
  }

  if (fetchError || !currentQ) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 space-y-4 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500" />
        <h2 className="text-lg font-bold">Failed to Initialize Examination</h2>
        <p className="text-xs text-muted-foreground max-w-md">{fetchError || "Questions could not be loaded."}</p>
        <Button onClick={() => window.location.reload()} size="sm" variant="outline">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-foreground flex flex-col select-none">
      {/* Hidden Proctoring Video & Canvas */}
      <video ref={videoRef} autoPlay playsInline muted className="hidden" />
      <canvas ref={canvasRef} className="hidden" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-border/80 bg-zinc-950/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Chapter & Exam Title */}
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded bg-[#E31B23] text-white font-bold flex items-center justify-center font-mono text-xs shrink-0 shadow-sm">
            ACM
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-bold font-mono tracking-wider text-white">CYBER WARRIOR 360</div>
            <div className="text-[10px] text-zinc-400 font-mono">Official Assessment · BIT Mesra</div>
          </div>
        </div>

        {/* Center: Countdown Timer */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold text-sm tracking-widest ${
            isTimeCritical
              ? "border-red-500/50 bg-red-500/10 text-red-500 animate-pulse"
              : "border-border/80 bg-zinc-900 text-zinc-100"
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>{timeFormatted}</span>
        </div>

        {/* Right: Proctoring Indicators & Submit Button */}
        <div className="flex items-center gap-3">
          {/* Save indicator */}
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-400">
            {saveStatus === "SAVING" && <span className="h-2 w-2 rounded-full bg-amber-400 animate-spin" />}
            {saveStatus === "SAVED" && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
            {saveStatus === "ERROR" && <span className="h-2 w-2 rounded-full bg-red-400" />}
            <span>
              {saveStatus === "SAVING" ? "Saving..." : saveStatus === "SAVED" ? "Saved ✓" : "Offline Retry"}
            </span>
          </span>

          {/* Camera status badge */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono border ${
              cameraActive
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
            title={cameraActive ? "Webcam Proctoring Active" : "Camera Disconnected"}
          >
            <Camera className="h-3 w-3" />
            <span className="hidden lg:inline">{cameraActive ? "REC" : "OFFLINE"}</span>
          </div>

          {/* Network status */}
          <div className="text-zinc-400" title={isOnline ? "Network Connected" : "Network Offline"}>
            {isOnline ? <Wifi className="h-4 w-4 text-emerald-400" /> : <WifiOff className="h-4 w-4 text-red-400" />}
          </div>

          {/* Finish / Submit Button */}
          <Button
            size="sm"
            onClick={() => setShowSubmitModal(true)}
            className="font-mono text-xs gap-1.5 bg-[#E31B23] hover:bg-red-700 text-white"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Finish Exam</span>
          </Button>
        </div>
      </header>

      {/* Main Content Area: Split into Question View (left/center) and Navigator (right) */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Card (8 cols) */}
        <main className="lg:col-span-8 space-y-6">
          {/* Question Header Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-zinc-100">
                  QUESTION {currentIndex + 1} OF {totalQuestions}
                </span>
                <span className="text-xs font-mono text-zinc-500">·</span>
                <span className="text-[11px] font-mono uppercase text-primary font-semibold">
                  {currentQ.topic.replace(/_/g, " ")}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                  {currentQ.difficulty}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                  +{currentQ.marks} Marks
                </span>
              </div>
            </div>

            {/* Question Text & Markdown */}
            <div className="text-sm sm:text-base text-zinc-100 leading-relaxed font-sans whitespace-pre-line">
              {currentQ.content}
            </div>

            {/* Code Snippet / Terminal Box (if present) */}
            {currentQ.codeSnippet && (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/90 p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-2 text-zinc-400 text-[10px] uppercase">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="h-3 w-3 text-primary" /> Terminal / Packet Evidence
                  </span>
                </div>
                <pre className="whitespace-pre">{currentQ.codeSnippet}</pre>
              </div>
            )}
          </div>

          {/* Interactive Answer Input Form */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="text-xs font-mono uppercase font-bold text-zinc-400 tracking-wider">
              Your Response
            </div>

            {/* Question Type: SINGLE_CHOICE / COMMAND_INTERPRETATION / SCENARIO_REASONING */}
            {(currentQ.type === "SINGLE_CHOICE" ||
              currentQ.type === "COMMAND_INTERPRETATION" ||
              currentQ.type === "SCENARIO_REASONING") && (
              <div className="space-y-2.5">
                {(currentQ.options as Array<{ id: string; text: string }> || []).map((opt) => {
                  const isSelected = String(currentAnswer?.response) === opt.id;
                  return (
                    <label
                      key={opt.id}
                      onClick={() => updateAnswer(opt.id)}
                      className={`flex items-start gap-3.5 p-3.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10 text-white font-medium"
                          : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${currentQ.id}`}
                        checked={isSelected}
                        onChange={() => updateAnswer(opt.id)}
                        className="mt-0.5 h-4 w-4 text-primary border-zinc-700 focus:ring-primary"
                      />
                      <div className="flex items-baseline gap-2 leading-relaxed">
                        <span className="font-mono font-bold text-zinc-400">{opt.id}.</span>
                        <span>{opt.text}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Question Type: MULTIPLE_CHOICE */}
            {currentQ.type === "MULTIPLE_CHOICE" && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-mono text-zinc-400 mb-2">
                  (Multiple options may be correct. Select all that apply.)
                </p>
                {(currentQ.options as Array<{ id: string; text: string }> || []).map((opt) => {
                  const currentSelected: string[] = Array.isArray(currentAnswer?.response)
                    ? currentAnswer.response
                    : [];
                  const isChecked = currentSelected.includes(opt.id);

                  function handleCheckboxChange() {
                    let next: string[];
                    if (isChecked) {
                      next = currentSelected.filter((id) => id !== opt.id);
                    } else {
                      next = [...currentSelected, opt.id];
                    }
                    updateAnswer(next.length > 0 ? next : null);
                  }

                  return (
                    <label
                      key={opt.id}
                      onClick={handleCheckboxChange}
                      className={`flex items-start gap-3.5 p-3.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-all ${
                        isChecked
                          ? "border-primary bg-primary/10 text-white font-medium"
                          : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={handleCheckboxChange}
                        className="mt-0.5 h-4 w-4 rounded text-primary border-zinc-700 focus:ring-primary"
                      />
                      <div className="flex items-baseline gap-2 leading-relaxed">
                        <span className="font-mono font-bold text-zinc-400">{opt.id}.</span>
                        <span>{opt.text}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Question Type: TRUE_FALSE */}
            {currentQ.type === "TRUE_FALSE" && (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: "true", label: "TRUE" },
                  { id: "false", label: "FALSE" },
                ].map((choice) => {
                  const isSelected = String(currentAnswer?.response) === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => updateAnswer(choice.id)}
                      className={`p-4 rounded-lg border font-mono font-bold text-sm tracking-wider transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10 text-white shadow-sm"
                          : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                      }`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Question Type: FILL_BLANK */}
            {currentQ.type === "FILL_BLANK" && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={currentAnswer?.response ?? ""}
                  onChange={(e) => updateAnswer(e.target.value)}
                  placeholder="Type your exact answer here..."
                  className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <p className="text-[11px] font-mono text-zinc-500">
                  Case-insensitive. Whitespace will be trimmed automatically.
                </p>
              </div>
            )}

            {/* Question Type: MATCH_FOLLOWING */}
            {currentQ.type === "MATCH_FOLLOWING" && (
              <div className="space-y-3">
                <p className="text-[11px] font-mono text-zinc-400">
                  Match each item on the left with the correct description:
                </p>
                {((currentQ.options as Array<{ id: string; left: string; right: string }>) || []).map((pair) => {
                  const currentMatches = (currentAnswer?.response as Record<string, string>) || {};
                  const allRightOptions = (
                    (currentQ.options as Array<{ id: string; left: string; right: string }>) || []
                  ).map((o) => o.right);

                  function handleMatchChange(selectedRight: string) {
                    const next = {
                      ...currentMatches,
                      [pair.id]: selectedRight,
                    };
                    updateAnswer(next);
                  }

                  return (
                    <div
                      key={pair.id}
                      className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="font-mono text-zinc-200 font-semibold">{pair.left}</div>
                      <select
                        value={currentMatches[pair.id] || ""}
                        onChange={(e) => handleMatchChange(e.target.value)}
                        className="px-3 py-1.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-200 text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary"
                      >
                        <option value="">-- Select Matching Option --</option>
                        {allRightOptions.map((opt, idx) => (
                          <option key={idx} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Question Type: SHORT_SUBJECTIVE & LONG_SUBJECTIVE */}
            {(currentQ.type === "SHORT_SUBJECTIVE" || currentQ.type === "LONG_SUBJECTIVE") && (
              <div className="space-y-3">
                <textarea
                  rows={currentQ.type === "LONG_SUBJECTIVE" ? 8 : 4}
                  value={currentAnswer?.response ?? ""}
                  onChange={(e) => updateAnswer(e.target.value)}
                  placeholder="Type your well-reasoned technical answer here..."
                  className="w-full p-4 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-sans text-white placeholder-zinc-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary leading-relaxed"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                  <span>
                    Word count:{" "}
                    {String(currentAnswer?.response || "")
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean).length}
                  </span>
                  <span>Will be evaluated manually according to technical rubric.</span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="font-mono text-xs gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
                disabled={currentIndex === totalQuestions - 1}
                className="font-mono text-xs gap-1"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearResponse}
                disabled={!currentAnswer?.isAnswered}
                className="font-mono text-xs text-zinc-400 hover:text-white"
              >
                Clear Response
              </Button>

              <Button
                type="button"
                variant={currentAnswer?.isMarkedForReview ? "secondary" : "outline"}
                size="sm"
                onClick={toggleMarkForReview}
                className={`font-mono text-xs gap-1.5 ${
                  currentAnswer?.isMarkedForReview
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                    : "text-zinc-400"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>{currentAnswer?.isMarkedForReview ? "Marked" : "Mark for Review"}</span>
              </Button>
            </div>
          </div>
        </main>

        {/* Right: Question Navigator Panel (4 cols) */}
        <aside className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-950 p-5 space-y-5 sticky top-20 shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
              Question Navigator
            </div>
            <div className="text-[11px] font-mono text-emerald-400 font-semibold">
              {answeredCount + answeredAndMarkedCount} / {totalQuestions} Answered
            </div>
          </div>

          {/* Legend Badges */}
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-emerald-500" />
              <span>Answered ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-amber-500" />
              <span>Marked ({markedCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-purple-500" />
              <span>Both ({answeredAndMarkedCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm border border-zinc-700 bg-zinc-900" />
              <span>Unanswered ({unansweredCount})</span>
            </div>
          </div>

          {/* Navigator Grid: 40 questions */}
          <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const isCurrent = idx === currentIndex;
              const isAnswered = ans?.isAnswered;
              const isMarked = ans?.isMarkedForReview;

              let style = "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700";

              if (isAnswered && isMarked) {
                style = "border-purple-500 bg-purple-600 text-white font-bold";
              } else if (isAnswered) {
                style = "border-emerald-500 bg-emerald-600 text-white font-bold";
              } else if (isMarked) {
                style = "border-amber-500 bg-amber-600 text-white font-bold";
              }

              if (isCurrent) {
                style += " ring-2 ring-white ring-offset-2 ring-offset-zinc-950";
              }

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 rounded-md border text-xs font-mono font-semibold flex items-center justify-center transition-all ${style}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Candidate Profile Widget */}
          <div className="pt-3 border-t border-zinc-800/80 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0 overflow-hidden">
              {user.image ? (
                <img src={user.image} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-200 truncate">{user.name}</div>
              <div className="text-[10px] text-zinc-500 font-mono truncate">{user.email}</div>
            </div>
          </div>
        </aside>
      </div>

      {/* FULLSCREEN WARNING MODAL (Overlay when user leaves fullscreen) */}
      {fullscreenWarning && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-red-500/50 bg-zinc-950 p-6 text-center space-y-4 shadow-2xl">
            <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Security Warning: Fullscreen Exited</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Exiting fullscreen violates proctoring policy and has been recorded in your examination audit timeline. Please return to fullscreen immediately to continue your assessment.
            </p>
            <Button
              onClick={async () => {
                try {
                  await document.documentElement.requestFullscreen();
                  setFullscreenWarning(false);
                } catch (e) {
                  console.warn(e);
                  setFullscreenWarning(false);
                }
              }}
              className="w-full font-mono text-xs gap-2 bg-red-600 hover:bg-red-700 text-white"
            >
              <Maximize2 className="h-4 w-4" />
              <span>Return to Fullscreen</span>
            </Button>
          </div>
        </div>
      )}

      {/* SUBMISSION CONFIRMATION MODAL */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Submit Examination?</h3>
                <p className="text-xs text-zinc-400">Review your completion status before final submission.</p>
              </div>
            </div>

            {/* Summary Box */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 grid grid-cols-3 gap-2 text-center text-xs font-mono">
              <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <div className="text-lg font-bold">{answeredCount + answeredAndMarkedCount}</div>
                <div className="text-[10px] uppercase">Answered</div>
              </div>
              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <div className="text-lg font-bold">{markedCount}</div>
                <div className="text-[10px] uppercase">Marked</div>
              </div>
              <div className="p-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-400">
                <div className="text-lg font-bold">{unansweredCount}</div>
                <div className="text-[10px] uppercase">Unanswered</div>
              </div>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Once submitted, your answers will be committed permanently. You will not be able to modify your responses or re-enter this examination session.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
                className="font-mono text-xs"
              >
                Cancel & Review
              </Button>
              <Button
                size="sm"
                onClick={handleSubmitExam}
                disabled={isSubmitting}
                className="font-mono text-xs gap-1.5 bg-[#E31B23] hover:bg-red-700 text-white"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Confirm Submission</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
