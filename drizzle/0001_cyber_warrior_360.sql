CREATE TABLE IF NOT EXISTS "exam_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"duration_minutes" integer DEFAULT 90 NOT NULL,
	"total_marks" integer DEFAULT 100 NOT NULL,
	"passing_marks" integer DEFAULT 40 NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"is_negative_marking" boolean DEFAULT false NOT NULL,
	"max_attempts" integer DEFAULT 1 NOT NULL,
	"fullscreen_required" boolean DEFAULT true NOT NULL,
	"webcam_required" boolean DEFAULT true NOT NULL,
	"snapshot_interval_min_seconds" integer DEFAULT 180 NOT NULL,
	"snapshot_interval_max_seconds" integer DEFAULT 360 NOT NULL,
	"blueprint" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"topic" text NOT NULL,
	"subtopic" text NOT NULL,
	"type" text NOT NULL,
	"difficulty" text DEFAULT 'INTERMEDIATE' NOT NULL,
	"content" text NOT NULL,
	"code_snippet" text,
	"options" jsonb,
	"correct_answer" jsonb NOT NULL,
	"marks" integer DEFAULT 1 NOT NULL,
	"negative_marks" numeric DEFAULT '0' NOT NULL,
	"explanation" text NOT NULL,
	"evaluation_rubric" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_conceptual" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"exam_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" text DEFAULT 'IN_PROGRESS' NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"submitted_at" timestamp,
	"expires_at" timestamp NOT NULL,
	"question_ids" jsonb NOT NULL,
	"current_question_index" integer DEFAULT 0 NOT NULL,
	"total_score" numeric DEFAULT '0' NOT NULL,
	"objective_score" numeric DEFAULT '0' NOT NULL,
	"subjective_score" numeric DEFAULT '0' NOT NULL,
	"is_passed" boolean,
	"evaluation_status" text DEFAULT 'PENDING_SUBJECTIVE' NOT NULL,
	"evaluated_by" text,
	"evaluated_at" timestamp,
	"evaluation_notes" text,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_att_user_exam_uniq" UNIQUE("user_id", "exam_id"),
	CONSTRAINT "exam_attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam_sessions"("id") ON DELETE cascade,
	CONSTRAINT "exam_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade,
	CONSTRAINT "exam_attempts_evaluated_by_fkey" FOREIGN KEY ("evaluated_by") REFERENCES "user"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_answers" (
	"id" text PRIMARY KEY NOT NULL,
	"attempt_id" text NOT NULL,
	"question_id" text NOT NULL,
	"response" jsonb,
	"is_answered" boolean DEFAULT false NOT NULL,
	"is_marked_for_review" boolean DEFAULT false NOT NULL,
	"time_spent_seconds" integer DEFAULT 0 NOT NULL,
	"is_auto_evaluated" boolean DEFAULT false NOT NULL,
	"is_correct" boolean,
	"obtained_marks" numeric DEFAULT '0' NOT NULL,
	"evaluator_feedback" text,
	"evaluated_by" text,
	"evaluated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_ans_att_q_uniq" UNIQUE("attempt_id", "question_id"),
	CONSTRAINT "exam_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE cascade,
	CONSTRAINT "exam_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "exam_questions"("id") ON DELETE cascade,
	CONSTRAINT "exam_answers_evaluated_by_fkey" FOREIGN KEY ("evaluated_by") REFERENCES "user"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_snapshots" (
	"id" text PRIMARY KEY NOT NULL,
	"attempt_id" text NOT NULL,
	"user_id" text NOT NULL,
	"exam_id" text NOT NULL,
	"image_url" text NOT NULL,
	"capture_timestamp" timestamp NOT NULL,
	"server_received_timestamp" timestamp DEFAULT now() NOT NULL,
	"sequence_number" integer NOT NULL,
	"provider" text DEFAULT 'LOCAL_SECURE_STORAGE' NOT NULL,
	"associated_event" text DEFAULT 'RANDOM_INTERVAL' NOT NULL,
	"upload_status" text DEFAULT 'SUCCESS' NOT NULL,
	"metadata" jsonb,
	CONSTRAINT "exam_snapshots_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE cascade,
	CONSTRAINT "exam_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade,
	CONSTRAINT "exam_snapshots_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam_sessions"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_proctoring_events" (
	"id" text PRIMARY KEY NOT NULL,
	"attempt_id" text NOT NULL,
	"user_id" text NOT NULL,
	"event_type" text NOT NULL,
	"severity" text DEFAULT 'INFO' NOT NULL,
	"metadata" jsonb,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "exam_proctoring_events_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE cascade,
	CONSTRAINT "exam_proctoring_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exam_results" (
	"id" text PRIMARY KEY NOT NULL,
	"attempt_id" text NOT NULL,
	"user_id" text NOT NULL,
	"exam_id" text NOT NULL,
	"total_marks" numeric NOT NULL,
	"max_marks" numeric NOT NULL,
	"percentage" numeric NOT NULL,
	"is_passed" boolean NOT NULL,
	"rank" integer,
	"correct_count" integer DEFAULT 0 NOT NULL,
	"incorrect_count" integer DEFAULT 0 NOT NULL,
	"unanswered_count" integer DEFAULT 0 NOT NULL,
	"topic_scores" jsonb NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp,
	"feedback_summary" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_res_att_uniq" UNIQUE("attempt_id"),
	CONSTRAINT "exam_results_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempts"("id") ON DELETE cascade,
	CONSTRAINT "exam_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade,
	CONSTRAINT "exam_results_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam_sessions"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_q_topic_idx" ON "exam_questions" ("topic");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_q_type_idx" ON "exam_questions" ("type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_q_diff_idx" ON "exam_questions" ("difficulty");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_att_user_idx" ON "exam_attempts" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_att_exam_idx" ON "exam_attempts" ("exam_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_att_status_idx" ON "exam_attempts" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_ans_att_idx" ON "exam_answers" ("attempt_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_ans_q_idx" ON "exam_answers" ("question_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_snap_att_idx" ON "exam_snapshots" ("attempt_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_snap_user_idx" ON "exam_snapshots" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_snap_seq_idx" ON "exam_snapshots" ("sequence_number");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_event_att_idx" ON "exam_proctoring_events" ("attempt_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_event_type_idx" ON "exam_proctoring_events" ("event_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_event_time_idx" ON "exam_proctoring_events" ("timestamp");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_res_user_idx" ON "exam_results" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cw_res_exam_idx" ON "exam_results" ("exam_id");

