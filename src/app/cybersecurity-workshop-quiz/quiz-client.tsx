"use client";

import * as React from "react";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Award,
  Terminal,
  HelpCircle,
} from "lucide-react";
import {
  cybersecurityQuizQuestions,
  evaluateAnswer,
  getScoreTier,
  type QuizQuestion,
} from "@/data/cybersecurity-quiz";

interface SubmissionRecord {
  questionId: number;
  selectedAnswers: string[];
  isCorrect: boolean;
  feedbackMessage: string;
}

export function CybersecurityQuizClient() {
  const [view, setView] = React.useState<"intro" | "quiz" | "results">("intro");
  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState(0);
  const [selectedAnswers, setSelectedAnswers] = React.useState<string[]>([]);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [showHint, setShowHint] = React.useState(false);
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  // Stored submission history for all completed questions
  const [submissions, setSubmissions] = React.useState<Record<number, SubmissionRecord>>({});

  const currentQuestion: QuizQuestion = cybersecurityQuizQuestions[currentQuestionIndex];
  const totalQuestions = cybersecurityQuizQuestions.length;

  // Calculate current score based on submissions
  const currentScore = Object.values(submissions).filter((sub) => sub.isCorrect).length;
  const currentSubmission = submissions[currentQuestion.id];

  // Start quiz handler
  const handleStartQuiz = React.useCallback(() => {
    setView("quiz");
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setIsSubmitted(false);
    setShowHint(false);
  }, []);

  // Option select handler
  const handleOptionToggle = React.useCallback(
    (optionId: string) => {
      if (isSubmitted) return;

      if (currentQuestion.type === "multi-select") {
        setSelectedAnswers((prev) =>
          prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
        );
      } else {
        // single-select or true-false
        setSelectedAnswers([optionId]);
      }
    },
    [isSubmitted, currentQuestion.type]
  );

  // Submit answer handler
  const handleSubmitAnswer = React.useCallback(() => {
    if (isSubmitted || selectedAnswers.length === 0) return;

    const evaluation = evaluateAnswer(currentQuestion, selectedAnswers);
    const record: SubmissionRecord = {
      questionId: currentQuestion.id,
      selectedAnswers: [...selectedAnswers],
      isCorrect: evaluation.isCorrect,
      feedbackMessage: evaluation.feedbackMessage,
    };

    setSubmissions((prev) => ({
      ...prev,
      [currentQuestion.id]: record,
    }));
    setIsSubmitted(true);
  }, [isSubmitted, selectedAnswers, currentQuestion]);

  // Next question or view results handler
  const handleNextQuestion = React.useCallback(() => {
    if (!isSubmitted) return;

    if (currentQuestionIndex + 1 < totalQuestions) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswers([]);
      setIsSubmitted(false);
      setShowHint(false);
    } else {
      setView("results");
    }
  }, [isSubmitted, currentQuestionIndex, totalQuestions]);

  // Retake quiz handler
  const handleRetakeQuiz = React.useCallback(() => {
    setSubmissions({});
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setIsSubmitted(false);
    setShowHint(false);
    setView("intro");
  }, []);

  // Copy summary to clipboard
  const handleCopySummary = async () => {
    const percentage = Math.round((currentScore / totalQuestions) * 100);
    const tier = getScoreTier(currentScore);
    const text = [
      `🛡️ Cybersecurity Common Sense Quiz Result`,
      `Score: ${currentScore}/${totalQuestions} (${percentage}%)`,
      `Standing: ${tier.title} (${tier.badge})`,
      `Evaluation: "${tier.message}"`,
      `Completed at: https://acmbitm.campsy.app/cybersecurity-workshop-quiz`,
      `ACM Student Chapter · BIT Mesra`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Fallback
      setCopiedSummary(false);
    }
  };

  // Global keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (view === "intro") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleStartQuiz();
        }
        return;
      }

      if (view === "quiz") {
        if (!isSubmitted) {
          // Number key shortcuts 1-4
          if (["1", "2", "3", "4"].includes(e.key)) {
            const index = parseInt(e.key, 10) - 1;
            if (currentQuestion.options[index]) {
              e.preventDefault();
              handleOptionToggle(currentQuestion.options[index].id);
            }
          }
          // Letter key shortcuts A-D
          const upperKey = e.key.toUpperCase();
          if (["A", "B", "C", "D"].includes(upperKey)) {
            const option = currentQuestion.options.find((opt) => opt.id === upperKey);
            if (option) {
              e.preventDefault();
              handleOptionToggle(option.id);
            }
          }
          // True/False keys
          if (currentQuestion.type === "true-false") {
            if (upperKey === "T") {
              e.preventDefault();
              handleOptionToggle("True");
            } else if (upperKey === "F") {
              e.preventDefault();
              handleOptionToggle("False");
            }
          }
          // Toggle Hint with H
          if (upperKey === "H") {
            e.preventDefault();
            setShowHint((prev) => !prev);
          }
          // Submit with Enter if selection exists
          if (e.key === "Enter" && selectedAnswers.length > 0) {
            e.preventDefault();
            handleSubmitAnswer();
          }
        } else {
          // Submitted state: Enter proceeds to next question
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleNextQuestion();
          }
        }
      }

      if (view === "results") {
        if (e.key.toLowerCase() === "r") {
          e.preventDefault();
          handleRetakeQuiz();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    view,
    isSubmitted,
    selectedAnswers,
    currentQuestion,
    handleStartQuiz,
    handleOptionToggle,
    handleSubmitAnswer,
    handleNextQuestion,
    handleRetakeQuiz,
  ]);

  // Percentage for progress bar
  const progressPercent = Math.round(
    ((currentQuestionIndex + (isSubmitted ? 1 : 0)) / totalQuestions) * 100
  );

  return (
    <div className="relative min-h-[calc(100vh-4rem)] w-full bg-[#060b14] text-slate-100 flex flex-col justify-start items-center px-4 sm:px-6 py-8 sm:py-12 selection:bg-cyan-500/30 selection:text-cyan-100">
      {/* Background Decorative Grid & Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 0%, #00e5ff 0%, transparent 45%), radial-gradient(circle at 100% 100%, #0284c7 0%, transparent 35%)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center">
        {/* ========================================================= */}
        {/* VIEW 1: INTRO SCREEN */}
        {/* ========================================================= */}
        {view === "intro" && (
          <div className="w-full flex flex-col items-center text-center space-y-8 animate-fadeIn">
            {/* Cybersecurity Workshop Identity Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-950/40 px-3.5 py-1.5 text-xs font-mono font-medium text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              <span>ACM BIT Mesra · Cyber Safety Workshop</span>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-4 max-w-2xl">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Cybersecurity Common Sense Quiz
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto">
                Test your cyber safety instincts. Can you spot the risks before they catch you?
              </p>
            </div>

            {/* Metadata Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-slate-300">
                <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                10 Questions
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Easy Level
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-slate-300">
                <Award className="h-3.5 w-3.5 text-sky-400" />
                Cybersecurity Awareness
              </span>
            </div>

            {/* Overview / Instructions Panel */}
            <div className="w-full text-left rounded-2xl border border-cyan-900/40 bg-slate-950/70 p-6 sm:p-7 shadow-xl backdrop-blur-sm space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-400 font-mono flex items-center gap-2">
                <Terminal className="h-4 w-4" />
                Quiz Guidelines
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 mt-2 shrink-0" />
                  <span>
                    <strong className="text-white">One Question at a Time:</strong> Lock in your
                    instincts step by step.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 mt-2 shrink-0" />
                  <span>
                    <strong className="text-white">Varied Formats:</strong> Includes Single-Choice,
                    Multi-Select, and True/False questions.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 mt-2 shrink-0" />
                  <span>
                    <strong className="text-white">Hints Available:</strong> Reveal situational clues
                    if you get stuck.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 mt-2 shrink-0" />
                  <span>
                    <strong className="text-white">Immediate Feedback:</strong> Learn why each answer
                    is safe or risky right away.
                  </span>
                </li>
              </ul>
            </div>

            {/* Start Button */}
            <div className="pt-2 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleStartQuiz}
                className="group relative inline-flex items-center justify-center gap-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-cyan-950 font-bold px-8 py-3.5 text-base sm:text-lg shadow-[0_0_25px_rgba(6,182,212,0.35)] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060b14]"
              >
                <span>Start Quiz</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>
              <span className="text-xs text-slate-400 font-mono">
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">Enter</kbd> to begin
              </span>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: ACTIVE QUESTION SCREEN */}
        {/* ========================================================= */}
        {view === "quiz" && (
          <div className="w-full flex flex-col space-y-6 animate-fadeIn">
            {/* Header: Progress & Score Tracker */}
            <div className="w-full space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm font-mono">
                <span className="font-semibold text-cyan-400 flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                  Question {currentQuestion.id} of {totalQuestions}
                </span>
                <span className="text-slate-400">
                  Completed: <strong className="text-white">{progressPercent}%</strong>
                </span>
              </div>

              {/* Progress Bar */}
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-sky-400 transition-all duration-300 ease-out shadow-[0_0_12px_rgba(6,182,212,0.5)]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Main Question Panel */}
            <div className="w-full rounded-2xl border border-cyan-900/40 bg-slate-950/80 p-6 sm:p-8 shadow-xl backdrop-blur-md space-y-6">
              {/* Question Metadata & Format Badge */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-medium text-slate-400">
                  <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{currentQuestion.category}</span>
                </div>

                {/* Question Type Indicator */}
                <div className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-mono font-medium">
                  {currentQuestion.type === "multi-select" ? (
                    <span className="text-amber-300 border-amber-500/30 bg-amber-500/10">
                      Multi-Select · Select every correct answer
                    </span>
                  ) : currentQuestion.type === "true-false" ? (
                    <span className="text-indigo-300 border-indigo-500/30 bg-indigo-500/10">
                      True / False
                    </span>
                  ) : (
                    <span className="text-cyan-300 border-cyan-500/30 bg-cyan-500/10">
                      Single-Choice
                    </span>
                  )}
                </div>
              </div>

              {/* Question Text */}
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white leading-relaxed">
                {currentQuestion.question}
              </h2>

              {/* Options Container */}
              <div
                className="space-y-3 pt-2"
                role={currentQuestion.type === "multi-select" ? "group" : "radiogroup"}
                aria-label={`Options for Question ${currentQuestion.id}`}
              >
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswers.includes(option.id);
                  const isCorrectAnswer = currentQuestion.correctAnswers.includes(option.id);

                  // Style states
                  let cardStyle =
                    "border-slate-800 bg-slate-900/70 text-slate-200 hover:border-cyan-500/40 hover:bg-slate-900/90";
                  let badgeStyle = "border-slate-700 bg-slate-800 text-slate-400";
                  let iconIndicator = null;

                  if (!isSubmitted) {
                    if (isSelected) {
                      cardStyle =
                        "border-cyan-400 bg-cyan-950/40 text-white shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-400/50";
                      badgeStyle = "border-cyan-400 bg-cyan-400 text-cyan-950 font-bold";
                    }
                  } else {
                    // Post-submission locked state
                    if (isCorrectAnswer) {
                      cardStyle =
                        "border-emerald-500/70 bg-emerald-950/30 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40";
                      badgeStyle = "border-emerald-500 bg-emerald-500 text-emerald-950 font-bold";
                      iconIndicator = (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 font-mono shrink-0">
                          <CheckCircle2 className="h-4 w-4" />
                          Correct
                        </span>
                      );
                    } else if (isSelected && !isCorrectAnswer) {
                      cardStyle =
                        "border-rose-500/70 bg-rose-950/30 text-rose-100 shadow-[0_0_15px_rgba(244,63,94,0.15)] ring-1 ring-rose-500/40";
                      badgeStyle = "border-rose-500 bg-rose-500 text-white font-bold";
                      iconIndicator = (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 font-mono shrink-0">
                          <XCircle className="h-4 w-4" />
                          Incorrect
                        </span>
                      );
                    } else {
                      cardStyle = "border-slate-800/60 bg-slate-950/40 text-slate-400 opacity-60";
                    }
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => handleOptionToggle(option.id)}
                      role={currentQuestion.type === "multi-select" ? "checkbox" : "radio"}
                      aria-checked={isSelected}
                      className={`w-full text-left rounded-xl border p-4 sm:p-4.5 transition-all duration-150 flex items-center justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-default ${cardStyle}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Option Identifier Pill (A, B, C, D or True/False) */}
                        <div
                          className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg border flex items-center justify-center text-xs sm:text-sm font-mono shrink-0 transition-colors ${badgeStyle}`}
                        >
                          {option.id}
                        </div>

                        {/* Option Text */}
                        <span className="text-sm sm:text-base leading-snug font-medium select-none">
                          {option.text}
                        </span>
                      </div>

                      {/* Right Indicator (Keyboard Hint or Post-submit status) */}
                      <div className="shrink-0 flex items-center gap-2">
                        {iconIndicator}
                        {!isSubmitted && (
                          <span className="hidden sm:inline-block text-[11px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            [{idx + 1}]
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Hint Control Accordion */}
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono text-cyan-400 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1.5 py-1"
                  aria-expanded={showHint}
                >
                  <Lightbulb className="h-4 w-4 text-cyan-400" />
                  <span>{showHint ? "Hide Hint" : "Show Hint"}</span>
                  {showHint ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  <span className="text-[11px] text-slate-400 font-normal">
                    (Press <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">H</kbd>)
                  </span>
                </button>

                {/* Hint Content Drawer */}
                {showHint && (
                  <div className="mt-3 rounded-xl border border-cyan-800/40 bg-cyan-950/20 p-4 text-sm text-cyan-100/90 leading-relaxed flex items-start gap-3 animate-fadeIn">
                    <HelpCircle className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold text-cyan-300">Security Hint: </strong>
                      <span>{currentQuestion.hint}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Post-submission Feedback & Explanation Panel */}
              {isSubmitted && currentSubmission && (
                <div
                  className={`rounded-xl border p-5 sm:p-6 space-y-3.5 animate-fadeIn ${
                    currentSubmission.isCorrect
                      ? "border-emerald-500/50 bg-emerald-950/25"
                      : "border-rose-500/50 bg-rose-950/25"
                  }`}
                  aria-live="polite"
                >
                  {/* Feedback Header */}
                  <div className="flex items-center gap-2.5">
                    {currentSubmission.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                        <span className="font-bold text-base text-emerald-300 font-mono">
                          Correct Answer! (+1 Point)
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
                        <span className="font-bold text-base text-rose-300 font-mono">
                          Incorrect
                        </span>
                      </>
                    )}
                  </div>

                  {/* Feedback Message */}
                  <p className="text-xs sm:text-sm text-slate-300 font-medium">
                    {currentSubmission.feedbackMessage}
                  </p>

                  {/* Full Security Explanation */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-1">
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
                      Why this matters in cyber defense:
                    </span>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-800">
                <div className="text-xs font-mono text-slate-400">
                  {currentQuestion.type === "multi-select" && !isSubmitted && (
                    <span>Select all correct options before confirming.</span>
                  )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto w-full sm:w-auto">
                  {!isSubmitted ? (
                    <button
                      type="button"
                      disabled={selectedAnswers.length === 0}
                      onClick={handleSubmitAnswer}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:hover:bg-cyan-500 text-cyan-950 font-bold px-6 py-2.5 text-sm sm:text-base shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed"
                    >
                      <Check className="h-4 w-4" />
                      <span>Confirm & Submit</span>
                      <span className="hidden sm:inline-block text-[11px] font-mono text-cyan-950/80">
                        [Enter]
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-cyan-950 font-bold px-6 py-2.5 text-sm sm:text-base shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <span>
                        {currentQuestionIndex + 1 < totalQuestions
                          ? "Next Question"
                          : "View Final Results"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                      <span className="hidden sm:inline-block text-[11px] font-mono text-cyan-950/80">
                        [Enter]
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: RESULTS SCREEN */}
        {/* ========================================================= */}
        {view === "results" && (
          <div className="w-full flex flex-col items-center space-y-8 animate-fadeIn">
            {/* Header Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-950/40 px-3.5 py-1.5 text-xs font-mono font-medium text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
              <Award className="h-4 w-4 text-cyan-400" />
              <span>Workshop Assessment Complete</span>
            </div>

            {/* Scorecard Hero Panel */}
            <div className="w-full rounded-2xl border border-cyan-900/40 bg-slate-950/80 p-6 sm:p-10 shadow-2xl backdrop-blur-md text-center space-y-6">
              {/* Score Display */}
              <div className="space-y-2">
                <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-400">
                  Final Score
                </span>
                <div className="text-5xl sm:text-6xl md:text-7xl font-extrabold text-white tracking-tight">
                  {currentScore}{" "}
                  <span className="text-slate-400 text-3xl sm:text-4xl md:text-5xl font-semibold">
                    / {totalQuestions}
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-bold text-cyan-300 font-mono">
                  {Math.round((currentScore / totalQuestions) * 100)}% Accuracy
                </div>
              </div>

              {/* Performance Tier Message */}
              {(() => {
                const tier = getScoreTier(currentScore);
                return (
                  <div className="max-w-xl mx-auto space-y-3 pt-2">
                    <div
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-mono font-semibold ${tier.colorClass}`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      <span>{tier.badge} · {tier.title}</span>
                    </div>
                    <p className="text-base sm:text-lg text-slate-200 font-medium leading-relaxed">
                      {tier.message}
                    </p>
                  </div>
                );
              })()}

              {/* Metric Breakdown Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <span className="text-xs font-mono text-slate-400 block">Total</span>
                  <span className="text-lg font-bold text-white">{totalQuestions}</span>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
                  <span className="text-xs font-mono text-emerald-400 block">Correct</span>
                  <span className="text-lg font-bold text-emerald-300">{currentScore}</span>
                </div>
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5">
                  <span className="text-xs font-mono text-rose-400 block">Incorrect</span>
                  <span className="text-lg font-bold text-rose-300">
                    {totalQuestions - currentScore}
                  </span>
                </div>
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3.5">
                  <span className="text-xs font-mono text-cyan-400 block">Pass Rate</span>
                  <span className="text-lg font-bold text-cyan-300">
                    {currentScore >= 7 ? "PASSED" : "REVIEW"}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetakeQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-cyan-950 font-bold px-6 py-2.5 text-sm sm:text-base shadow-lg transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retake Quiz</span>
                  <span className="hidden sm:inline-block text-[11px] font-mono text-cyan-950/80">
                    [R]
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 hover:border-slate-600 bg-slate-900 text-slate-200 font-semibold px-5 py-2.5 text-sm sm:text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span className="text-emerald-400">Score Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-cyan-400" />
                      <span>Copy Result Summary</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Comprehensive Answer Review Breakdown */}
            <div className="w-full space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-cyan-400" />
                  Detailed Question Breakdown & Explanations
                </h3>
                <span className="text-xs font-mono text-slate-400">10 Questions</span>
              </div>

              <div className="space-y-4">
                {cybersecurityQuizQuestions.map((question) => {
                  const record = submissions[question.id];
                  const isCorrect = record?.isCorrect ?? false;
                  const userAnswers = record?.selectedAnswers || [];

                  return (
                    <div
                      key={question.id}
                      className={`w-full rounded-2xl border p-5 sm:p-6 space-y-3.5 transition-all ${
                        isCorrect
                          ? "border-emerald-500/40 bg-slate-950/80"
                          : "border-rose-500/40 bg-slate-950/80"
                      }`}
                    >
                      {/* Item Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="text-xs font-mono text-slate-400 block">
                            Question {question.id} · {question.category}
                          </span>
                          <h4 className="text-sm sm:text-base font-semibold text-white leading-snug">
                            {question.question}
                          </h4>
                        </div>

                        {/* Status Badge */}
                        <div
                          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono font-semibold border ${
                            isCorrect
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                              : "border-rose-500/40 bg-rose-500/10 text-rose-400"
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Correct</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Incorrect</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Answers Comparison */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm font-mono pt-1">
                        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                          <span className="text-slate-400 block text-[11px]">Your Selection:</span>
                          <span
                            className={
                              isCorrect
                                ? "text-emerald-300 font-semibold"
                                : "text-rose-300 font-semibold"
                            }
                          >
                            {userAnswers.length > 0 ? userAnswers.join(", ") : "None"}
                          </span>
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                          <span className="text-slate-400 block text-[11px]">Correct Answer:</span>
                          <span className="text-emerald-300 font-semibold">
                            {question.correctAnswers.join(", ")}
                          </span>
                        </div>
                      </div>

                      {/* Security Explanation */}
                      <div className="pt-2 border-t border-slate-800/80 text-xs sm:text-sm text-slate-300 leading-relaxed">
                        <strong className="text-cyan-300 font-medium">Takeaway: </strong>
                        <span>{question.explanation}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
