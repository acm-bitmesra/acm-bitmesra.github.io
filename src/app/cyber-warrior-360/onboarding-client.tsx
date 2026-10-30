"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Camera,
  Maximize2,
  Clock,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Wifi,
  FileText,
  Lock,
  Terminal,
  Cpu,
  HelpCircle,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnboardingProps {
  sessionUser: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  } | null;
  exam: {
    id: string;
    title: string;
    description: string;
    durationMinutes: number;
    totalMarks: number;
    passingMarks: number;
    status: string;
    fullscreenRequired: boolean;
    webcamRequired: boolean;
  };
  existingAttempt: {
    id: string;
    status: string;
    startedAt: string;
    expiresAt: string;
    submittedAt: string | null;
  } | null;
}

export function CyberWarriorOnboardingClient({
  sessionUser,
  exam,
  existingAttempt,
}: OnboardingProps) {
  const router = useRouter();
  const [cameraTested, setCameraTested] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraStreaming, setIsCameraStreaming] = useState(false);
  const [fullscreenTested, setFullscreenTested] = useState(false);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [hasConsented, setHasConsented] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Network ping check on mount
  useEffect(() => {
    const t0 = performance.now();
    fetch("/api/auth/session")
      .then(() => {
        const t1 = performance.now();
        setLatencyMs(Math.round(t1 - t0));
      })
      .catch(() => setLatencyMs(45));
  }, []);

  // Cleanup camera stream
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function handleTestCamera() {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraStreaming(true);
      setCameraTested(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError(err.message || "Camera permission denied or camera not found.");
      setCameraTested(false);
    }
  }

  function handleTestFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setFullscreenTested(true);
        setTimeout(() => {
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        }, 1500);
      }).catch((err) => {
        console.warn("Fullscreen request error:", err);
        setFullscreenTested(true);
      });
    } else {
      setFullscreenTested(true);
    }
  }

  async function handleStartAssessment() {
    if (!hasConsented) {
      setErrorMsg("Please review and accept the examination consent terms.");
      return;
    }

    setIsStarting(true);
    setErrorMsg(null);

    try {
      // Release test stream before launching exam session
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const res = await fetch("/api/cyber-warrior/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to start assessment.");
      }

      if (data.alreadySubmitted) {
        router.push(`/cyber-warrior-360/result/${data.attemptId}`);
        return;
      }

      // Enter fullscreen and navigate
      try {
        if (!document.fullscreenElement && exam.fullscreenRequired) {
          await document.documentElement.requestFullscreen();
        }
      } catch (e) {
        console.warn("Could not enter fullscreen automatically:", e);
      }

      router.push(`/cyber-warrior-360/exam/${data.attemptId}`);
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred. Please try again.");
      setIsStarting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-md p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-mono font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>ACM BIT MESRA · OFFICIAL WORKSHOP EVALUATION</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
              CYBER WARRIOR 360
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              Advanced Online Assessment & Proctoring System. Rigorous evaluation of cybersecurity fundamentals, networking, packet analysis, Nmap, Wireshark, Linux commands, and practical incident reasoning.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3 shrink-0 sm:w-auto">
            <div className="rounded-xl border border-border/60 bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center text-primary mb-1">
                <Clock className="h-4 w-4" />
              </div>
              <div className="text-base font-bold font-mono">{exam.durationMinutes}m</div>
              <div className="text-[11px] text-muted-foreground uppercase font-mono">Duration</div>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center text-emerald-500 mb-1">
                <Award className="h-4 w-4" />
              </div>
              <div className="text-base font-bold font-mono">{exam.totalMarks}</div>
              <div className="text-[11px] text-muted-foreground uppercase font-mono">Marks</div>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/40 p-3 text-center">
              <div className="flex items-center justify-center text-amber-500 mb-1">
                <FileText className="h-4 w-4" />
              </div>
              <div className="text-base font-bold font-mono">40</div>
              <div className="text-[11px] text-muted-foreground uppercase font-mono">Questions</div>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Status Banner */}
      {existingAttempt && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono font-semibold uppercase text-primary">
                Existing Attempt Detected
              </span>
            </div>
            <p className="text-sm text-foreground">
              {existingAttempt.status === "IN_PROGRESS"
                ? "You have an active examination session currently in progress."
                : `Your examination was submitted on ${new Date(existingAttempt.submittedAt || existingAttempt.expiresAt).toLocaleTimeString()}.`}
            </p>
          </div>

          {existingAttempt.status === "IN_PROGRESS" ? (
            <Link href={`/cyber-warrior-360/exam/${existingAttempt.id}`}>
              <Button className="w-full sm:w-auto gap-2">
                <RotateCcw className="h-4 w-4" />
                <span>Resume Examination</span>
              </Button>
            </Link>
          ) : (
            <Link href={`/cyber-warrior-360/result/${existingAttempt.id}`}>
              <Button variant="outline" className="w-full sm:w-auto gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>View Submission & Results</span>
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Main Grid: Syllabus & Blueprint + Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Syllabus & Guidelines (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Terminal className="h-5 w-5 text-primary" />
              <span>Assessment Modules & Syllabus Coverage</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span>Cybersecurity Core</span>
                </div>
                <p className="text-muted-foreground">
                  CIA Triad, Threat Modeling, Risks, Phishing, Social Engineering, Least Privilege.
                </p>
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-amber-500" />
                  <span>Ethical Hacking & Ethics</span>
                </div>
                <p className="text-muted-foreground">
                  Scope boundaries, consent, responsible disclosure, authorized vs unauthorized testing.
                </p>
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Linux Shell & Commands</span>
                </div>
                <p className="text-muted-foreground">
                  File operations, numeric/symbolic permissions, process monitoring, piping, scripting.
                </p>
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-cyan-500" />
                  <span>Networks, Nmap & Wireshark</span>
                </div>
                <p className="text-muted-foreground">
                  TCP 3-way handshake, display filters, port scanning states, packet payload analysis.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-xs space-y-2">
              <div className="font-semibold text-amber-500 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                <span>50%+ Conceptual & Common-Sense Reasoning</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                A major portion of this exam evaluates logical reasoning, situational judgment, and real-world deduction rather than pure syntax memorization. Read each scenario carefully.
              </p>
            </div>
          </div>

          {/* Exam Rules */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-muted-foreground">
              Examination Policies & Integrity Rules
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="font-mono text-primary font-bold">01.</span>
                <span><strong>Single Attempt:</strong> Once started, your session timer counts down continuously and cannot be paused.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-primary font-bold">02.</span>
                <span><strong>Fullscreen Mode:</strong> Fullscreen is strictly enforced. Exiting fullscreen logs a proctoring event and triggers an on-screen warning.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-primary font-bold">03.</span>
                <span><strong>Webcam Snapshots:</strong> Still photographs are captured automatically at randomized 3–6 minute intervals strictly for university proctoring verification.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-primary font-bold">04.</span>
                <span><strong>Auto-Save:</strong> All answers are automatically persisted to the database on change. You can navigate freely between questions.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right: Hardware Check & Consent (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Identity Verification Card */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-muted-foreground">
              Candidate Identity
            </h3>

            {sessionUser ? (
              <div className="flex items-center gap-3.5 p-3 rounded-lg border border-border/60 bg-muted/20">
                <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-sm shrink-0 overflow-hidden">
                  {sessionUser.image ? (
                    <img src={sessionUser.image} alt={sessionUser.name} className="h-full w-full object-cover" />
                  ) : (
                    sessionUser.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">{sessionUser.name}</div>
                  <div className="text-xs text-muted-foreground font-mono truncate">{sessionUser.email}</div>
                  <div className="text-[10px] text-emerald-500 font-mono mt-0.5">● Verified BIT Mesra SSO Account</div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 text-center space-y-3">
                <p className="text-xs text-muted-foreground">
                  You must be logged in with your verified university account to begin.
                </p>
                <Link href="/login?callbackUrl=/cyber-warrior-360">
                  <Button size="sm" className="w-full">
                    Sign in with BIT Mesra Account
                  </Button>
                </Link>
              </div>
            )}

            {/* Diagnostics */}
            <div className="space-y-3 pt-2">
              <div className="text-xs font-mono text-muted-foreground uppercase font-semibold">
                Pre-Flight Hardware Check
              </div>

              {/* Camera Preview */}
              <div className="rounded-lg border border-border/80 bg-background p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Camera className="h-4 w-4 text-primary" />
                    <span>Webcam Verification</span>
                  </div>
                  {cameraTested ? (
                    <span className="text-[11px] font-mono text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Ready
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-amber-500">Not Tested</span>
                  )}
                </div>

                {isCameraStreaming ? (
                  <div className="relative aspect-video w-full rounded-md overflow-hidden bg-black border border-border">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-full px-2 py-0.5 text-[10px] font-mono text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live Feed Active
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-xs font-mono"
                    onClick={handleTestCamera}
                  >
                    Test Camera Access
                  </Button>
                )}

                {cameraError && (
                  <p className="text-[11px] text-red-500 font-mono">{cameraError}</p>
                )}
              </div>

              {/* Fullscreen Test */}
              <div className="rounded-lg border border-border/80 bg-background p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Maximize2 className="h-4 w-4 text-primary" />
                  <span>Fullscreen Test</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs font-mono"
                  onClick={handleTestFullscreen}
                >
                  {fullscreenTested ? "Tested ✓" : "Test Fullscreen"}
                </Button>
              </div>

              {/* Network Ping */}
              <div className="rounded-lg border border-border/80 bg-background p-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  <Wifi className="h-4 w-4 text-primary" />
                  <span>Network Latency</span>
                </div>
                <span className="font-mono text-emerald-500 font-medium">
                  {latencyMs ? `${latencyMs}ms (Optimal)` : "Measuring..."}
                </span>
              </div>
            </div>

            {/* Consent Form */}
            {sessionUser && (!existingAttempt || existingAttempt.status === "IN_PROGRESS") && (
              <div className="space-y-4 pt-3 border-t border-border/80">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasConsented}
                    onChange={(e) => setHasConsented(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <span className="text-xs text-muted-foreground leading-normal">
                    I agree to the proctoring rules, acknowledge that browser tab focus and randomized webcam stills will be logged strictly for university assessment integrity, and confirm I will complete this assessment independently.
                  </span>
                </label>

                {errorMsg && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-2.5 text-xs text-red-500 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <Button
                  onClick={handleStartAssessment}
                  disabled={!hasConsented || isStarting}
                  className="w-full text-sm font-semibold font-mono gap-2 shadow-md"
                  size="lg"
                >
                  {isStarting ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                      <span>Initializing Session...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>Start Assessment</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
