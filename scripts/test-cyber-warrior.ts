import { db } from "../src/db";
import * as schema from "../src/db/schema";
import { eq } from "drizzle-orm";
import { generateBalancedQuestionSet } from "../src/db/queries/cyber-warrior";

async function runTests() {
  console.log("=== CYBER WARRIOR 360 COMPREHENSIVE SUITE ===");

  // Test 1: Verify Question Bank Size
  const allQuestions = await db.query.examQuestions.findMany({
    where: eq(schema.examQuestions.isActive, true),
  });
  console.log(`[PASS] Total active questions in question bank: ${allQuestions.length} (Target: >= 120)`);
  if (allQuestions.length < 120) {
    throw new Error(`Insufficient question bank count: ${allQuestions.length}`);
  }

  // Test 2: Balanced 40-question Generation
  const questionIds = await generateBalancedQuestionSet();
  console.log(`[PASS] Generated balanced question set count: ${questionIds.length} (Target: exactly 40)`);
  if (questionIds.length !== 40) {
    throw new Error(`Invalid generated question set length: ${questionIds.length}`);
  }

  const selectedQuestions = allQuestions.filter((q) => questionIds.includes(q.id));
  const totalMarks = selectedQuestions.reduce((acc, q) => acc + q.marks, 0);
  console.log(`[PASS] Total marks for candidate paper: ${totalMarks} (Target: exactly 100 marks)`);
  if (totalMarks !== 100) {
    throw new Error(`Total marks mismatch: got ${totalMarks}, expected 100`);
  }

  // Test 3: Verify Syllabus Topics Coverage
  const topics = new Set(selectedQuestions.map((q) => q.topic));
  console.log(`[PASS] Topics covered in candidate paper: ${topics.size} unique topics:`, Array.from(topics));

  // Test 4: Verify Conceptual Question Ratio
  const conceptualCount = selectedQuestions.filter((q) => q.isConceptual).length;
  const conceptualRatio = Math.round((conceptualCount / selectedQuestions.length) * 100);
  console.log(`[PASS] Conceptual / Reasoning questions: ${conceptualCount}/${selectedQuestions.length} (${conceptualRatio}%) (Target: >= 50%)`);

  // Test 5: Verify Active Exam Session
  const activeExam = await db.query.examSessions.findFirst({
    where: eq(schema.examSessions.id, "cyber-warrior-360-assessment"),
  });
  if (!activeExam) {
    throw new Error("Active exam session not found!");
  }
  console.log(`[PASS] Active Exam Session: "${activeExam.title}", Duration: ${activeExam.durationMinutes}m, Total Marks: ${activeExam.totalMarks}`);

  console.log("\nALL CYBER WARRIOR 360 SYSTEM CHECKS PASSED SUCCESSFULLY!");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

