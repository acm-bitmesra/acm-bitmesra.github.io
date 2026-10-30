import { pgTable, text, timestamp, boolean, integer, numeric, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * ==============================================================================
 * CYBER WARRIOR 360 – ADVANCED ONLINE ASSESSMENT & PROCTORING PLATFORM
 * ACM Student Chapter, Birla Institute of Technology, Mesra
 * ==============================================================================
 */

// 1. Exam Sessions / Templates
export const examSessions = pgTable("exam_sessions", {
  id: text("id").primaryKey(), // e.g. "cw360-oct-2026"
  title: text("title").notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull().default(90),
  totalMarks: integer("total_marks").notNull().default(100),
  passingMarks: integer("passing_marks").notNull().default(40),
  status: text("status").notNull().default("PUBLISHED"), // "DRAFT" | "PUBLISHED" | "ARCHIVED"
  isNegativeMarking: boolean("is_negative_marking").default(false).notNull(),
  maxAttempts: integer("max_attempts").default(1).notNull(),
  fullscreenRequired: boolean("fullscreen_required").default(true).notNull(),
  webcamRequired: boolean("webcam_required").default(true).notNull(),
  snapshotIntervalMinSeconds: integer("snapshot_interval_min_seconds").default(180).notNull(), // 3 mins
  snapshotIntervalMaxSeconds: integer("snapshot_interval_max_seconds").default(360).notNull(), // 6 mins
  blueprint: jsonb("blueprint").$type<{
    totalQuestions: number;
    distribution: Record<string, number>;
  }>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 2. Question Bank (120+ Curated Questions across Workshop Syllabus)
export const examQuestions = pgTable(
  "exam_questions",
  {
    id: text("id").primaryKey(), // e.g. "cw360-q-001"
    topic: text("topic").notNull(),
    subtopic: text("subtopic").notNull(),
    type: text("type").notNull(), // "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FILL_BLANK" | "MATCH_FOLLOWING" | "COMMAND_INTERPRETATION" | "SCENARIO_REASONING" | "SHORT_SUBJECTIVE" | "LONG_SUBJECTIVE"
    difficulty: text("difficulty").notNull().default("INTERMEDIATE"), // "EASY" | "INTERMEDIATE" | "ADVANCED"
    content: text("content").notNull(),
    codeSnippet: text("code_snippet"),
    options: jsonb("options").$type<
      | Array<{ id: string; text: string }>
      | Array<{ id: string; left: string; right: string }>
      | null
    >(),
    correctAnswer: jsonb("correct_answer").$type<
      string | string[] | boolean | Record<string, string>
    >().notNull(), // Strictly secret, kept server-side only
    marks: integer("marks").notNull().default(1),
    negativeMarks: numeric("negative_marks").default("0").notNull(),
    explanation: text("explanation").notNull(),
    evaluationRubric: text("evaluation_rubric"),
    isActive: boolean("is_active").default(true).notNull(),
    isConceptual: boolean("is_conceptual").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cw_q_topic_idx").on(table.topic),
    index("cw_q_type_idx").on(table.type),
    index("cw_q_diff_idx").on(table.difficulty),
  ]
);

// 3. Exam Attempts (Candidate Instances)
export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: text("id").primaryKey(), // e.g. "att_xyz123"
    examId: text("exam_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("IN_PROGRESS"), // "IN_PROGRESS" | "SUBMITTED" | "EXPIRED" | "EVALUATED" | "DISQUALIFIED"
    startedAt: timestamp("started_at").defaultNow().notNull(),
    submittedAt: timestamp("submitted_at"),
    expiresAt: timestamp("expires_at").notNull(), // Server-authoritative countdown limit
    questionIds: jsonb("question_ids").$type<string[]>().notNull(), // Balanced question IDs allocated to this candidate
    currentQuestionIndex: integer("current_question_index").default(0).notNull(),
    totalScore: numeric("total_score").default("0").notNull(),
    objectiveScore: numeric("objective_score").default("0").notNull(),
    subjectiveScore: numeric("subjective_score").default("0").notNull(),
    isPassed: boolean("is_passed"),
    evaluationStatus: text("evaluation_status").default("PENDING_SUBJECTIVE").notNull(), // "PENDING_SUBJECTIVE" | "COMPLETED"
    evaluatedBy: text("evaluated_by").references(() => user.id),
    evaluatedAt: timestamp("evaluated_at"),
    evaluationNotes: text("evaluation_notes"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cw_att_user_idx").on(table.userId),
    index("cw_att_exam_idx").on(table.examId),
    index("cw_att_status_idx").on(table.status),
    uniqueIndex("cw_att_user_exam_uniq").on(table.userId, table.examId),
  ]
);

// 4. Candidate Question Answers
export const examAnswers = pgTable(
  "exam_answers",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => examQuestions.id, { onDelete: "cascade" }),
    response: jsonb("response").$type<
      string | string[] | boolean | Record<string, string> | null
    >(),
    isAnswered: boolean("is_answered").default(false).notNull(),
    isMarkedForReview: boolean("is_marked_for_review").default(false).notNull(),
    timeSpentSeconds: integer("time_spent_seconds").default(0).notNull(),
    isAutoEvaluated: boolean("is_auto_evaluated").default(false).notNull(),
    isCorrect: boolean("is_correct"),
    obtainedMarks: numeric("obtained_marks").default("0").notNull(),
    evaluatorFeedback: text("evaluator_feedback"),
    evaluatedBy: text("evaluated_by").references(() => user.id),
    evaluatedAt: timestamp("evaluated_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cw_ans_att_idx").on(table.attemptId),
    index("cw_ans_q_idx").on(table.questionId),
    uniqueIndex("cw_ans_att_q_uniq").on(table.attemptId, table.questionId),
  ]
);

// 5. Webcam Snapshots & Proctoring Evidence
export const examSnapshots = pgTable(
  "exam_snapshots",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: text("exam_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(), // Data URI or private storage URL
    captureTimestamp: timestamp("capture_timestamp").notNull(),
    serverReceivedTimestamp: timestamp("server_received_timestamp").defaultNow().notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    provider: text("provider").default("LOCAL_SECURE_STORAGE").notNull(), // "LOCAL_SECURE_STORAGE" | "IMGBB"
    associatedEvent: text("associated_event").default("RANDOM_INTERVAL").notNull(),
    uploadStatus: text("upload_status").default("SUCCESS").notNull(),
    metadata: jsonb("metadata").$type<{
      width?: number;
      height?: number;
      sizeBytes?: number;
      mimeType?: string;
    }>(),
  },
  (table) => [
    index("cw_snap_att_idx").on(table.attemptId),
    index("cw_snap_user_idx").on(table.userId),
    index("cw_snap_seq_idx").on(table.sequenceNumber),
  ]
);

// 6. Proctoring Behavioral Events & Telemetry
export const examProctoringEvents = pgTable(
  "exam_proctoring_events",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(), // "FULLSCREEN_EXIT" | "VISIBILITY_HIDDEN" | "WINDOW_BLUR" | etc.
    severity: text("severity").default("INFO").notNull(), // "INFO" | "WARNING" | "CRITICAL"
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => [
    index("cw_event_att_idx").on(table.attemptId),
    index("cw_event_type_idx").on(table.eventType),
    index("cw_event_time_idx").on(table.timestamp),
  ]
);

// 7. Exam Results & Performance Analytics
export const examResults = pgTable(
  "exam_results",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: text("exam_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "cascade" }),
    totalMarks: numeric("total_marks").notNull(),
    maxMarks: numeric("max_marks").notNull(),
    percentage: numeric("percentage").notNull(),
    isPassed: boolean("is_passed").notNull(),
    rank: integer("rank"),
    correctCount: integer("correct_count").default(0).notNull(),
    incorrectCount: integer("incorrect_count").default(0).notNull(),
    unansweredCount: integer("unanswered_count").default(0).notNull(),
    topicScores: jsonb("topic_scores").$type<
      Record<
        string,
        {
          obtained: number;
          total: number;
          percentage: number;
        }
      >
    >().notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    publishedAt: timestamp("published_at"),
    feedbackSummary: text("feedback_summary"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("cw_res_att_uniq").on(table.attemptId),
    index("cw_res_user_idx").on(table.userId),
    index("cw_res_exam_idx").on(table.examId),
  ]
);

