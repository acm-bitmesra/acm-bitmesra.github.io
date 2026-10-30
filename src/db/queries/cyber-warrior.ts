import { db } from "@/db";
import * as schema from "@/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";

export interface CandidateQuestion {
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

export async function getActiveExamSession(examId = "cyber-warrior-360-assessment") {
  return await db.query.examSessions.findFirst({
    where: eq(schema.examSessions.id, examId),
  });
}

export async function getExamSessionById(id: string) {
  return await db.query.examSessions.findFirst({
    where: eq(schema.examSessions.id, id),
  });
}

export async function getUserAttempt(userId: string, examId: string) {
  return await db.query.examAttempts.findFirst({
    where: and(
      eq(schema.examAttempts.userId, userId),
      eq(schema.examAttempts.examId, examId)
    ),
  });
}

export async function getAttemptWithDetails(attemptId: string) {
  const attempt = await db.query.examAttempts.findFirst({
    where: eq(schema.examAttempts.id, attemptId),
  });

  if (!attempt) return null;

  const [exam, answers, userRecord] = await Promise.all([
    db.query.examSessions.findFirst({
      where: eq(schema.examSessions.id, attempt.examId),
    }),
    db.query.examAnswers.findMany({
      where: eq(schema.examAnswers.attemptId, attemptId),
    }),
    db.query.user.findFirst({
      where: eq(schema.user.id, attempt.userId),
    }),
  ]);

  return {
    ...attempt,
    exam,
    answers,
    user: userRecord,
  };
}

/**
 * Generates a topic-balanced and type-balanced question set from the question bank.
 * Blueprint: 40 questions total, exactly 100 marks:
 * - 10 Single Choice (20 marks)
 * - 4 Multiple Choice (8 marks)
 * - 4 True / False (4 marks)
 * - 4 Fill in the blanks (4 marks)
 * - 4 Match the following (8 marks)
 * - 4 Command interpretation (12 marks)
 * - 6 Scenario reasoning (30 marks)
 * - 3 Short subjective (9 marks)
 * - 1 Long subjective (5 marks)
 */
export async function generateBalancedQuestionSet(): Promise<string[]> {
  const allActiveQuestions = await db.query.examQuestions.findMany({
    where: eq(schema.examQuestions.isActive, true),
  });

  // Group by question type
  const byType: Record<string, typeof allActiveQuestions> = {};
  for (const q of allActiveQuestions) {
    if (!byType[q.type]) byType[q.type] = [];
    byType[q.type].push(q);
  }

  const blueprintTargets: Record<string, number> = {
    SINGLE_CHOICE: 10,
    MULTIPLE_CHOICE: 4,
    TRUE_FALSE: 4,
    FILL_BLANK: 4,
    MATCH_FOLLOWING: 4,
    COMMAND_INTERPRETATION: 4,
    SCENARIO_REASONING: 6,
    SHORT_SUBJECTIVE: 3,
    LONG_SUBJECTIVE: 1,
  };

  const selectedIds: string[] = [];
  const selectedSet = new Set<string>();

  for (const [type, count] of Object.entries(blueprintTargets)) {
    const pool = byType[type] || [];
    // Shuffle pool using Fisher-Yates
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, count);
    for (const q of chosen) {
      selectedIds.push(q.id);
      selectedSet.add(q.id);
    }
  }

  // If there's any deficit below 40, backfill from remaining unused questions
  if (selectedIds.length < 40) {
    const remaining = allActiveQuestions
      .filter((q) => !selectedSet.has(q.id))
      .sort(() => Math.random() - 0.5);
    
    for (const q of remaining) {
      if (selectedIds.length >= 40) break;
      selectedIds.push(q.id);
      selectedSet.add(q.id);
    }
  }

  // Shuffle final presentation order while keeping questions diverse
  return selectedIds.sort(() => Math.random() - 0.5);
}

/**
 * Starts or retrieves an exam attempt for a candidate.
 * Server-authoritative timer: expiresAt = startedAt + durationMinutes
 */
export async function startOrCreateAttempt(userId: string, examId = "cyber-warrior-360-assessment", ip?: string, userAgent?: string) {
  // Check if attempt already exists
  const existing = await getUserAttempt(userId, examId);
  if (existing) {
    // Check if expired
    const now = new Date();
    if (existing.status === "IN_PROGRESS" && now > new Date(existing.expiresAt)) {
      await db
        .update(schema.examAttempts)
        .set({
          status: "EXPIRED",
          submittedAt: existing.expiresAt,
          updatedAt: now,
        })
        .where(eq(schema.examAttempts.id, existing.id));

      return await getUserAttempt(userId, examId);
    }
    return existing;
  }

  const exam = await getActiveExamSession(examId);
  if (!exam) {
    throw new Error("Assessment session not found or inactive.");
  }

  const questionIds = await generateBalancedQuestionSet();
  const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + exam.durationMinutes * 60 * 1000);

  const [attempt] = await db
    .insert(schema.examAttempts)
    .values({
      id: attemptId,
      examId,
      userId,
      status: "IN_PROGRESS",
      startedAt,
      expiresAt,
      questionIds,
      currentQuestionIndex: 0,
      totalScore: "0",
      objectiveScore: "0",
      subjectiveScore: "0",
      evaluationStatus: "PENDING_SUBJECTIVE",
      ipAddress: ip || null,
      userAgent: userAgent || null,
      createdAt: startedAt,
      updatedAt: startedAt,
    })
    .returning();

  // Pre-seed empty answer records for fast indexed updates
  const answerInserts = questionIds.map((qId) => ({
    id: `ans_${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${qId}`,
    attemptId,
    questionId: qId,
    isAnswered: false,
    isMarkedForReview: false,
    timeSpentSeconds: 0,
    isAutoEvaluated: false,
    obtainedMarks: "0",
    createdAt: startedAt,
    updatedAt: startedAt,
  }));

  if (answerInserts.length > 0) {
    await db.insert(schema.examAnswers).values(answerInserts);
  }

  // Record exam start event
  await recordProctoringEvent({
    attemptId,
    userId,
    eventType: "EXAM_STARTED",
    severity: "INFO",
    metadata: {
      startedAt: startedAt.toISOString(),
      durationMinutes: exam.durationMinutes,
      questionCount: questionIds.length,
      ip,
    },
  });

  return attempt;
}

/**
 * Fetches sanitized questions for a candidate attempt.
 * Crucially removes `correctAnswer` and `explanation` so no answers leak!
 */
export async function getCandidateQuestionsForAttempt(questionIds: string[]): Promise<CandidateQuestion[]> {
  if (questionIds.length === 0) return [];

  const rawQuestions = await db.query.examQuestions.findMany({
    where: inArray(schema.examQuestions.id, questionIds),
  });

  // Preserve order of questionIds
  const map = new Map(rawQuestions.map((q) => [q.id, q]));

  return questionIds
    .map((id) => map.get(id))
    .filter(Boolean)
    .map((q) => ({
      id: q!.id,
      topic: q!.topic,
      subtopic: q!.subtopic,
      type: q!.type,
      difficulty: q!.difficulty,
      content: q!.content,
      codeSnippet: q!.codeSnippet,
      options: q!.options,
      marks: q!.marks,
      negativeMarks: q!.negativeMarks,
      isConceptual: q!.isConceptual,
    }));
}

/**
 * Saves candidate response and evaluates objective questions server-side.
 */
export async function saveCandidateAnswer({
  attemptId,
  questionId,
  response,
  isMarkedForReview,
  timeSpentSeconds = 0,
}: {
  attemptId: string;
  questionId: string;
  response: any;
  isMarkedForReview?: boolean;
  timeSpentSeconds?: number;
}) {
  const attempt = await db.query.examAttempts.findFirst({
    where: eq(schema.examAttempts.id, attemptId),
  });

  if (!attempt || attempt.status !== "IN_PROGRESS") {
    throw new Error("Exam attempt is not in progress or has been submitted.");
  }

  const question = await db.query.examQuestions.findFirst({
    where: eq(schema.examQuestions.id, questionId),
  });

  if (!question) {
    throw new Error("Question not found.");
  }

  // Determine if response is non-empty
  const hasValue =
    response !== null &&
    response !== undefined &&
    response !== "" &&
    (!Array.isArray(response) || response.length > 0) &&
    (typeof response !== "object" || Object.keys(response).length > 0);

  // Evaluate objective questions server-side
  let isAutoEvaluated = false;
  let isCorrect: boolean | null = null;
  let obtainedMarks = "0";

  const isObjective = [
    "SINGLE_CHOICE",
    "MULTIPLE_CHOICE",
    "TRUE_FALSE",
    "FILL_BLANK",
    "MATCH_FOLLOWING",
    "COMMAND_INTERPRETATION",
    "SCENARIO_REASONING",
  ].includes(question.type);

  if (isObjective && hasValue) {
    isAutoEvaluated = true;
    isCorrect = evaluateObjectiveAnswer(question, response);
    obtainedMarks = isCorrect ? String(question.marks) : "0";
  }

  // Upsert into exam_answers
  const existing = await db.query.examAnswers.findFirst({
    where: and(
      eq(schema.examAnswers.attemptId, attemptId),
      eq(schema.examAnswers.questionId, questionId)
    ),
  });

  if (existing) {
    await db
      .update(schema.examAnswers)
      .set({
        response,
        isAnswered: hasValue,
        isMarkedForReview: isMarkedForReview ?? existing.isMarkedForReview,
        timeSpentSeconds: (existing.timeSpentSeconds || 0) + (timeSpentSeconds || 0),
        isAutoEvaluated,
        isCorrect,
        obtainedMarks,
        updatedAt: new Date(),
      })
      .where(eq(schema.examAnswers.id, existing.id));
  } else {
    await db.insert(schema.examAnswers).values({
      id: `ans_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      attemptId,
      questionId,
      response,
      isAnswered: hasValue,
      isMarkedForReview: Boolean(isMarkedForReview),
      timeSpentSeconds: timeSpentSeconds || 0,
      isAutoEvaluated,
      isCorrect,
      obtainedMarks,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  // Update attempt timestamp
  await db
    .update(schema.examAttempts)
    .set({ updatedAt: new Date() })
    .where(eq(schema.examAttempts.id, attemptId));

  return { success: true, isAnswered: hasValue };
}

/**
 * Server-side objective answer evaluator.
 */
function evaluateObjectiveAnswer(question: typeof schema.examQuestions.$inferSelect, response: any): boolean {
  const correct = question.correctAnswer;

  if (question.type === "SINGLE_CHOICE" || question.type === "COMMAND_INTERPRETATION" || question.type === "SCENARIO_REASONING") {
    return String(response).trim().toUpperCase() === String(correct).trim().toUpperCase();
  }

  if (question.type === "TRUE_FALSE") {
    return String(response).toLowerCase() === String(correct).toLowerCase();
  }

  if (question.type === "FILL_BLANK") {
    const candidateStr = String(response).trim().toLowerCase();
    const correctStr = String(correct).trim().toLowerCase();
    return candidateStr === correctStr;
  }

  if (question.type === "MULTIPLE_CHOICE") {
    if (!Array.isArray(response) || !Array.isArray(correct)) return false;
    const sortedResp = [...response].map((s) => String(s).toUpperCase()).sort();
    const sortedCorrect = [...correct].map((s) => String(s).toUpperCase()).sort();
    return JSON.stringify(sortedResp) === JSON.stringify(sortedCorrect);
  }

  if (question.type === "MATCH_FOLLOWING") {
    if (typeof response !== "object" || typeof correct !== "object") return false;
    const keys = Object.keys(correct as Record<string, string>);
    for (const k of keys) {
      if ((response as Record<string, string>)[k] !== (correct as Record<string, string>)[k]) {
        return false;
      }
    }
    return true;
  }

  return false;
}

/**
 * Submits the examination attempt and calculates scores.
 */
export async function submitExamAttempt(attemptId: string) {
  const attempt = await db.query.examAttempts.findFirst({
    where: eq(schema.examAttempts.id, attemptId),
  });

  if (!attempt) throw new Error("Attempt not found");
  if (attempt.status === "SUBMITTED" || attempt.status === "EVALUATED") {
    return attempt;
  }

  const answers = await db.query.examAnswers.findMany({
    where: eq(schema.examAnswers.attemptId, attemptId),
  });

  const rawQuestions = await db.query.examQuestions.findMany({
    where: inArray(schema.examQuestions.id, attempt.questionIds),
  });

  const questionMap = new Map(rawQuestions.map((q) => [q.id, q]));

  let objectiveScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let hasSubjective = false;

  const topicScores: Record<string, { obtained: number; total: number; percentage: number }> = {};

  for (const q of rawQuestions) {
    const t = q.topic;
    if (!topicScores[t]) {
      topicScores[t] = { obtained: 0, total: 0, percentage: 0 };
    }
    topicScores[t].total += q.marks;

    if (q.type === "SHORT_SUBJECTIVE" || q.type === "LONG_SUBJECTIVE") {
      hasSubjective = true;
    }
  }

  for (const ans of answers) {
    const q = questionMap.get(ans.questionId);
    if (!q) continue;

    if (!ans.isAnswered) {
      unansweredCount++;
      continue;
    }

    if (ans.isAutoEvaluated) {
      if (ans.isCorrect) {
        const marks = Number(ans.obtainedMarks) || q.marks;
        objectiveScore += marks;
        correctCount++;
        if (topicScores[q.topic]) {
          topicScores[q.topic].obtained += marks;
        }
      } else {
        incorrectCount++;
      }
    }
  }

  // Compute topic percentages
  for (const t of Object.keys(topicScores)) {
    const item = topicScores[t];
    item.percentage = item.total > 0 ? Math.round((item.obtained / item.total) * 100) : 0;
  }

  const submittedAt = new Date();
  const evaluationStatus = hasSubjective ? "PENDING_SUBJECTIVE" : "COMPLETED";
  const totalScore = objectiveScore; // Subjective pending
  const exam = await getActiveExamSession(attempt.examId);
  const maxMarks = exam?.totalMarks || 100;
  const percentage = Math.round((totalScore / maxMarks) * 100);
  const isPassed = percentage >= (exam?.passingMarks || 40);

  // Update attempt
  const [updatedAttempt] = await db
    .update(schema.examAttempts)
    .set({
      status: "SUBMITTED",
      submittedAt,
      objectiveScore: String(objectiveScore),
      totalScore: String(totalScore),
      isPassed,
      evaluationStatus,
      updatedAt: submittedAt,
    })
    .where(eq(schema.examAttempts.id, attemptId))
    .returning();

  // Create or update result record
  const existingResult = await db.query.examResults.findFirst({
    where: eq(schema.examResults.attemptId, attemptId),
  });

  if (!existingResult) {
    await db.insert(schema.examResults).values({
      id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      attemptId,
      userId: attempt.userId,
      examId: attempt.examId,
      totalMarks: String(totalScore),
      maxMarks: String(maxMarks),
      percentage: String(percentage),
      isPassed,
      correctCount,
      incorrectCount,
      unansweredCount,
      topicScores,
      isPublished: false,
      createdAt: submittedAt,
      updatedAt: submittedAt,
    });
  }

  // Record submission event
  await recordProctoringEvent({
    attemptId,
    userId: attempt.userId,
    eventType: "EXAM_SUBMITTED",
    severity: "INFO",
    metadata: {
      submittedAt: submittedAt.toISOString(),
      objectiveScore,
      answeredCount: answers.filter((a) => a.isAnswered).length,
    },
  });

  return updatedAttempt;
}

/**
 * Record a transparent consent-based proctoring event.
 */
export async function recordProctoringEvent({
  attemptId,
  userId,
  eventType,
  severity = "INFO",
  metadata,
}: {
  attemptId: string;
  userId: string;
  eventType: string;
  severity?: "INFO" | "WARNING" | "CRITICAL";
  metadata?: Record<string, unknown>;
}) {
  const eventId = `pevt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  return await db.insert(schema.examProctoringEvents).values({
    id: eventId,
    attemptId,
    userId,
    eventType,
    severity,
    metadata: metadata || null,
    timestamp: new Date(),
  });
}

/**
 * Save candidate webcam snapshot evidence.
 */
export async function saveExamSnapshot({
  attemptId,
  userId,
  examId,
  imageUrl,
  sequenceNumber,
  provider = "LOCAL_SECURE_STORAGE",
  associatedEvent = "RANDOM_INTERVAL",
  metadata,
}: {
  attemptId: string;
  userId: string;
  examId: string;
  imageUrl: string;
  sequenceNumber: number;
  provider?: string;
  associatedEvent?: string;
  metadata?: Record<string, unknown>;
}) {
  const snapshotId = `snap_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const now = new Date();

  return await db.insert(schema.examSnapshots).values({
    id: snapshotId,
    attemptId,
    userId,
    examId,
    imageUrl,
    captureTimestamp: now,
    serverReceivedTimestamp: now,
    sequenceNumber,
    provider,
    associatedEvent,
    uploadStatus: "SUCCESS",
    metadata: metadata || null,
  });
}

/**
 * Admin: Get all participants for live dashboard
 */
export async function getAdminParticipants(examId = "cyber-warrior-360-assessment") {
  const attempts = await db.query.examAttempts.findMany({
    where: eq(schema.examAttempts.examId, examId),
    orderBy: [desc(schema.examAttempts.startedAt)],
  });

  const userIds = attempts.map((a) => a.userId);
  const users = userIds.length > 0
    ? await db.query.user.findMany({ where: inArray(schema.user.id, userIds) })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const attemptIds = attempts.map((a) => a.id);
  const events = attemptIds.length > 0
    ? await db.query.examProctoringEvents.findMany({ where: inArray(schema.examProctoringEvents.attemptId, attemptIds) })
    : [];
  const answers = attemptIds.length > 0
    ? await db.query.examAnswers.findMany({ where: inArray(schema.examAnswers.attemptId, attemptIds) })
    : [];
  const snapshots = attemptIds.length > 0
    ? await db.query.examSnapshots.findMany({ where: inArray(schema.examSnapshots.attemptId, attemptIds) })
    : [];

  return attempts.map((att) => {
    const user = userMap.get(att.userId);
    const attEvents = events.filter((e) => e.attemptId === att.id);
    const attAnswers = answers.filter((a) => a.attemptId === att.id);
    const attSnaps = snapshots.filter((s) => s.attemptId === att.id);
    const answeredCount = attAnswers.filter((a) => a.isAnswered).length;
    const unansweredCount = (att.questionIds?.length || 40) - answeredCount;

    // Check last event for full screen and camera status
    const lastFsEvent = [...attEvents]
      .reverse()
      .find((e) => e.eventType === "FULLSCREEN_ENTER" || e.eventType === "FULLSCREEN_EXIT");
    const isFullscreen = lastFsEvent ? lastFsEvent.eventType === "FULLSCREEN_ENTER" : true;

    const lastCamEvent = [...attEvents]
      .reverse()
      .find((e) => e.eventType === "CAMERA_ACTIVATED" || e.eventType === "CAMERA_DEACTIVATED");
    const isCameraActive = lastCamEvent ? lastCamEvent.eventType === "CAMERA_ACTIVATED" : true;

    const latestSnap = [...attSnaps].sort((a, b) => b.captureTimestamp.getTime() - a.captureTimestamp.getTime())[0];

    return {
      attemptId: att.id,
      userId: att.userId,
      userName: user?.name || "Student",
      userEmail: user?.email || "",
      userImage: user?.image || null,
      status: att.status,
      startedAt: att.startedAt,
      expiresAt: att.expiresAt,
      submittedAt: att.submittedAt,
      totalQuestions: att.questionIds?.length || 40,
      answeredCount,
      unansweredCount,
      isFullscreen,
      isCameraActive,
      eventCount: attEvents.length,
      snapshotCount: attSnaps.length,
      lastSnapshotUrl: latestSnap?.imageUrl || null,
      lastSnapshotTime: latestSnap?.captureTimestamp || null,
      objectiveScore: att.objectiveScore,
      totalScore: att.totalScore,
      evaluationStatus: att.evaluationStatus,
    };
  });
}

/**
 * Admin: Get overview high-level KPI metrics
 */
export async function getAdminOverviewStats(examId = "cyber-warrior-360-assessment") {
  const [exam, attempts, questionsCount, events, snapshots] = await Promise.all([
    db.query.examSessions.findFirst({ where: eq(schema.examSessions.id, examId) }),
    db.query.examAttempts.findMany({ where: eq(schema.examAttempts.examId, examId) }),
    db.query.examQuestions.findMany({ where: eq(schema.examQuestions.isActive, true) }),
    db.query.examProctoringEvents.findMany({
      orderBy: [desc(schema.examProctoringEvents.timestamp)],
      limit: 100,
    }),
    db.query.examSnapshots.findMany({
      where: eq(schema.examSnapshots.examId, examId),
    }),
  ]);

  const totalAttempts = attempts.length;
  const inProgress = attempts.filter((a) => a.status === "IN_PROGRESS").length;
  const submitted = attempts.filter((a) => a.status === "SUBMITTED" || a.status === "EVALUATED").length;
  const pendingSubjective = attempts.filter(
    (a) => (a.status === "SUBMITTED" || a.status === "EVALUATED") && a.evaluationStatus === "PENDING_SUBJECTIVE"
  ).length;

  const scores = attempts
    .filter((a) => a.status === "SUBMITTED" || a.status === "EVALUATED")
    .map((a) => Number(a.totalScore || 0));

  const avgScore =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : 0;

  const passedCount = attempts.filter((a) => a.isPassed).length;
  const passRate = submitted > 0 ? Math.round((passedCount / submitted) * 100) : 0;

  const warningIncidents = events.filter((e) => e.severity === "WARNING").length;
  const criticalIncidents = events.filter((e) => e.severity === "CRITICAL").length;

  return {
    exam,
    totalAttempts,
    inProgress,
    submitted,
    pendingSubjective,
    avgScore,
    passRate,
    passedCount,
    totalQuestions: questionsCount.length,
    totalSnapshots: snapshots.length,
    warningIncidents,
    criticalIncidents,
    recentEvents: events.slice(0, 10),
  };
}

/**
 * Admin: Get proctoring gallery snapshots and events
 */
export async function getAdminProctoringGallery(examId = "cyber-warrior-360-assessment") {
  const [snapshots, events, users] = await Promise.all([
    db.query.examSnapshots.findMany({
      where: eq(schema.examSnapshots.examId, examId),
      orderBy: [desc(schema.examSnapshots.captureTimestamp)],
      limit: 150,
    }),
    db.query.examProctoringEvents.findMany({
      orderBy: [desc(schema.examProctoringEvents.timestamp)],
      limit: 150,
    }),
    db.query.user.findMany(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  const enrichedSnapshots = snapshots.map((s) => ({
    ...s,
    userName: userMap.get(s.userId)?.name || "Participant",
    userEmail: userMap.get(s.userId)?.email || "",
  }));

  const enrichedEvents = events.map((e) => ({
    ...e,
    userName: userMap.get(e.userId)?.name || "Participant",
    userEmail: userMap.get(e.userId)?.email || "",
  }));

  return {
    snapshots: enrichedSnapshots,
    events: enrichedEvents,
  };
}

/**
 * Admin: Get results list with objective and subjective marks
 */
export async function getAdminResultsList(examId = "cyber-warrior-360-assessment") {
  const attempts = await db.query.examAttempts.findMany({
    where: eq(schema.examAttempts.examId, examId),
    orderBy: [desc(schema.examAttempts.submittedAt)],
  });

  const userIds = attempts.map((a) => a.userId);
  const users =
    userIds.length > 0
      ? await db.query.user.findMany({ where: inArray(schema.user.id, userIds) })
      : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const results = await db.query.examResults.findMany({
    where: eq(schema.examResults.examId, examId),
  });
  const resultMap = new Map(results.map((r) => [r.attemptId, r]));

  return attempts.map((att) => {
    const user = userMap.get(att.userId);
    const res = resultMap.get(att.id);

    return {
      attemptId: att.id,
      userId: att.userId,
      userName: user?.name || "Candidate",
      userEmail: user?.email || "",
      userImage: user?.image || null,
      status: att.status,
      startedAt: att.startedAt,
      submittedAt: att.submittedAt,
      objectiveScore: Number(att.objectiveScore || 0),
      subjectiveScore: Number(att.subjectiveScore || 0),
      totalScore: Number(att.totalScore || 0),
      isPassed: att.isPassed,
      evaluationStatus: att.evaluationStatus,
      isPublished: res?.isPublished || false,
      publishedAt: res?.publishedAt || null,
      rank: res?.rank || null,
      percentage: Number(res?.percentage || 0),
      correctCount: res?.correctCount || 0,
      incorrectCount: res?.incorrectCount || 0,
      unansweredCount: res?.unansweredCount || 0,
    };
  });
}

/**
 * Admin: Get subjective submission questions and answers for grading console
 */
export async function getSubjectiveSubmissionForGrading(attemptId: string) {
  const attempt = await db.query.examAttempts.findFirst({
    where: eq(schema.examAttempts.id, attemptId),
  });
  if (!attempt) return null;

  const [userRecord, exam, answers] = await Promise.all([
    db.query.user.findFirst({ where: eq(schema.user.id, attempt.userId) }),
    db.query.examSessions.findFirst({ where: eq(schema.examSessions.id, attempt.examId) }),
    db.query.examAnswers.findMany({ where: eq(schema.examAnswers.attemptId, attemptId) }),
  ]);

  const subjectiveQuestionIds = attempt.questionIds || [];
  const questions =
    subjectiveQuestionIds.length > 0
      ? await db.query.examQuestions.findMany({
          where: inArray(schema.examQuestions.id, subjectiveQuestionIds),
        })
      : [];

  const subjectiveQuestions = questions.filter(
    (q) => q.type === "SHORT_SUBJECTIVE" || q.type === "LONG_SUBJECTIVE"
  );

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const gradingItems = subjectiveQuestions.map((q) => {
    const ans = answerMap.get(q.id);
    return {
      questionId: q.id,
      answerId: ans?.id,
      type: q.type,
      topic: q.topic,
      subtopic: q.subtopic,
      content: q.content,
      codeSnippet: q.codeSnippet,
      maxMarks: q.marks,
      rubric: q.evaluationRubric,
      candidateResponse: (ans?.response as string) || "No response provided",
      assignedMarks: ans?.obtainedMarks ? Number(ans.obtainedMarks) : 0,
      evaluatorFeedback: ans?.evaluatorFeedback || "",
      isEvaluated: !!ans?.evaluatedAt,
      evaluatedAt: ans?.evaluatedAt,
    };
  });

  return {
    attemptId: attempt.id,
    userId: attempt.userId,
    userName: userRecord?.name || "Candidate",
    userEmail: userRecord?.email || "",
    examTitle: exam?.title || "Assessment",
    status: attempt.status,
    evaluationStatus: attempt.evaluationStatus,
    objectiveScore: Number(attempt.objectiveScore || 0),
    subjectiveScore: Number(attempt.subjectiveScore || 0),
    totalScore: Number(attempt.totalScore || 0),
    passingMarks: exam?.passingMarks || 40,
    gradingItems,
  };
}

/**
 * Admin: Grade a subjective answer and update scores
 */
export async function gradeSubjectiveAnswer({
  attemptId,
  answerId,
  marksObtained,
  feedback,
  evaluatorId,
}: {
  attemptId: string;
  answerId: string;
  marksObtained: number;
  feedback: string;
  evaluatorId: string;
}) {
  const now = new Date();

  // 1. Update the answer
  await db
    .update(schema.examAnswers)
    .set({
      obtainedMarks: String(marksObtained),
      evaluatorFeedback: feedback,
      evaluatedBy: evaluatorId,
      evaluatedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.examAnswers.id, answerId));

  // 2. Fetch all answers and the attempt
  const allAnswers = await db.query.examAnswers.findMany({
    where: eq(schema.examAnswers.attemptId, attemptId),
  });

  const attempt = await db.query.examAttempts.findFirst({
    where: eq(schema.examAttempts.id, attemptId),
  });
  if (!attempt) throw new Error("Attempt not found");

  const exam = await db.query.examSessions.findFirst({
    where: eq(schema.examSessions.id, attempt.examId),
  });

  // Calculate subjective score
  const subjectiveQIds = attempt.questionIds || [];
  const questions =
    subjectiveQIds.length > 0
      ? await db.query.examQuestions.findMany({
          where: inArray(schema.examQuestions.id, subjectiveQIds),
        })
      : [];
  const subjMap = new Set(
    questions.filter((q) => q.type === "SHORT_SUBJECTIVE" || q.type === "LONG_SUBJECTIVE").map((q) => q.id)
  );

  let newSubjScore = 0;
  let allSubjEvaluated = true;

  for (const ans of allAnswers) {
    if (subjMap.has(ans.questionId)) {
      newSubjScore += Number(ans.obtainedMarks || 0);
      if (!ans.evaluatedAt && ans.id !== answerId) {
        allSubjEvaluated = false;
      }
    }
  }

  const objScore = Number(attempt.objectiveScore || 0);
  const totalScore = objScore + newSubjScore;
  const passingMarks = exam?.passingMarks || 40;
  const isPassed = totalScore >= passingMarks;

  const newStatus = allSubjEvaluated ? "COMPLETED" : "PENDING_SUBJECTIVE";

  await db
    .update(schema.examAttempts)
    .set({
      subjectiveScore: String(newSubjScore),
      totalScore: String(totalScore),
      evaluationStatus: newStatus,
      isPassed,
      evaluatedBy: evaluatorId,
      evaluatedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.examAttempts.id, attemptId));

  // Also update examResults
  const existingResult = await db.query.examResults.findFirst({
    where: eq(schema.examResults.attemptId, attemptId),
  });

  if (existingResult) {
    const maxMarks = Number(existingResult.maxMarks || 100);
    const percentage = Math.round((totalScore / maxMarks) * 1000) / 10;

    await db
      .update(schema.examResults)
      .set({
        totalMarks: String(totalScore),
        percentage: String(percentage),
        isPassed,
        updatedAt: now,
      })
      .where(eq(schema.examResults.id, existingResult.id));
  }

  return { success: true, subjectiveScore: newSubjScore, totalScore, isPassed, status: newStatus };
}

/**
 * Admin: Toggle publishing results for candidates
 */
export async function toggleExamResultsPublish(examId: string, isPublished: boolean) {
  const now = new Date();
  await db
    .update(schema.examResults)
    .set({
      isPublished,
      publishedAt: isPublished ? now : null,
      updatedAt: now,
    })
    .where(eq(schema.examResults.examId, examId));

  return { success: true, isPublished };
}

/**
 * Admin: Question bank query
 */
export async function getAdminQuestionsBank() {
  return await db.query.examQuestions.findMany({
    orderBy: [desc(schema.examQuestions.createdAt)],
  });
}

/**
 * Admin: Toggle question active state
 */
export async function toggleQuestionActive(questionId: string, isActive: boolean) {
  const now = new Date();
  await db
    .update(schema.examQuestions)
    .set({
      isActive,
      updatedAt: now,
    })
    .where(eq(schema.examQuestions.id, questionId));

  return { success: true, questionId, isActive };
}

/**
 * Admin: Update exam settings
 */
export async function updateExamSessionSettings(
  examId: string,
  data: Partial<{
    title: string;
    description: string;
    durationMinutes: number;
    totalMarks: number;
    passingMarks: number;
    status: string;
    isNegativeMarking: boolean;
    fullscreenRequired: boolean;
    webcamRequired: boolean;
  }>
) {
  const now = new Date();
  await db
    .update(schema.examSessions)
    .set({
      ...data,
      updatedAt: now,
    })
    .where(eq(schema.examSessions.id, examId));

  return { success: true };
}
