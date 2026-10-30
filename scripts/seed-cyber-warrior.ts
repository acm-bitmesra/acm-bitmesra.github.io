import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as dotenv from "dotenv";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { CYBER_WARRIOR_QUESTIONS } from "../src/data/cyber-warrior-questions";

dotenv.config({ path: ".env.local" });
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ ERROR: DATABASE_URL is not set.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const db = drizzle(sql, { schema });

async function seedCyberWarrior() {
  console.log("🛡️ Seeding CYBER WARRIOR 360 Question Bank & Examination Template...");
  console.log(`Total questions in dataset: ${CYBER_WARRIOR_QUESTIONS.length}`);

  if (CYBER_WARRIOR_QUESTIONS.length < 120) {
    throw new Error(`Insufficient questions: expected at least 120, got ${CYBER_WARRIOR_QUESTIONS.length}`);
  }

  // 1. Seed or update the Master Exam Session
  const EXAM_ID = "cyber-warrior-360-assessment";
  const existingExam = await db.query.examSessions.findFirst({
    where: (s, { eq }) => eq(s.id, EXAM_ID),
  });

  if (!existingExam) {
    await db.insert(schema.examSessions).values({
      id: EXAM_ID,
      title: "CYBER WARRIOR 360 – CYBERSECURITY ASSESSMENT",
      description: "Official comprehensive assessment and proctoring examination for the CYBER WARRIOR 360 cybersecurity workshop at BIT Mesra.",
      durationMinutes: 90,
      totalMarks: 100,
      passingMarks: 40,
      status: "PUBLISHED",
      isNegativeMarking: false,
      maxAttempts: 1,
      fullscreenRequired: true,
      webcamRequired: true,
      snapshotIntervalMinSeconds: 180, // 3 mins
      snapshotIntervalMaxSeconds: 360, // 6 mins
      blueprint: {
        totalQuestions: 40,
        distribution: {
          SINGLE_CHOICE: 10,
          MULTIPLE_CHOICE: 4,
          TRUE_FALSE: 4,
          FILL_BLANK: 4,
          MATCH_FOLLOWING: 4,
          COMMAND_INTERPRETATION: 4,
          SCENARIO_REASONING: 6,
          SHORT_SUBJECTIVE: 3,
          LONG_SUBJECTIVE: 1,
        },
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log("✅ Created Exam Session: CYBER WARRIOR 360 – CYBERSECURITY ASSESSMENT");
  } else {
    console.log("ℹ️ Exam session already exists. Updating configuration...");
    await db
      .update(schema.examSessions)
      .set({
        title: "CYBER WARRIOR 360 – CYBERSECURITY ASSESSMENT",
        durationMinutes: 90,
        totalMarks: 100,
        status: "PUBLISHED",
        updatedAt: new Date(),
      })
      .where(eq(schema.examSessions.id, EXAM_ID));
  }

  // 2. Batch Insert / Upsert Questions
  console.log(`Inserting ${CYBER_WARRIOR_QUESTIONS.length} curated questions into 'exam_questions'...`);

  let insertedCount = 0;
  for (const q of CYBER_WARRIOR_QUESTIONS) {
    await db
      .insert(schema.examQuestions)
      .values({
        id: q.id,
        topic: q.topic,
        subtopic: q.subtopic,
        type: q.type,
        difficulty: q.difficulty,
        content: q.content,
        codeSnippet: q.codeSnippet || null,
        options: q.options || null,
        correctAnswer: q.correctAnswer,
        marks: q.marks,
        negativeMarks: q.negativeMarks || "0",
        explanation: q.explanation,
        evaluationRubric: q.evaluationRubric || null,
        isActive: true,
        isConceptual: q.isConceptual,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.examQuestions.id,
        set: {
          topic: q.topic,
          subtopic: q.subtopic,
          type: q.type,
          difficulty: q.difficulty,
          content: q.content,
          codeSnippet: q.codeSnippet || null,
          options: q.options || null,
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          negativeMarks: q.negativeMarks || "0",
          explanation: q.explanation,
          evaluationRubric: q.evaluationRubric || null,
          isActive: true,
          isConceptual: q.isConceptual,
          updatedAt: new Date(),
        },
      });
    insertedCount++;
  }

  console.log(`✅ Successfully seeded and verified ${insertedCount} questions in Neon PostgreSQL!`);
}

seedCyberWarrior().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});

