import assert from "node:assert";
import {
  cybersecurityQuizQuestions,
  evaluateAnswer,
  getScoreTier,
} from "../src/data/cybersecurity-quiz.ts";

console.log("🧪 Running Comprehensive Cybersecurity Quiz Test Suite...\n");

// 1. Verify 10 questions present and in order
console.log("1. Verifying Question Integrity & Sequence...");
assert.strictEqual(cybersecurityQuizQuestions.length, 10, "Quiz must contain exactly 10 questions");

for (let i = 0; i < 10; i++) {
  const q = cybersecurityQuizQuestions[i];
  assert.strictEqual(q.id, i + 1, `Question ${i + 1} id must match sequence`);
  assert.ok(q.question && q.question.length > 10, `Question ${i + 1} must have descriptive text`);
  assert.ok(q.options && q.options.length >= 2, `Question ${i + 1} must have at least 2 options`);
  assert.ok(q.correctAnswers && q.correctAnswers.length >= 1, `Question ${i + 1} must have correct answer(s)`);
  assert.ok(q.explanation && q.explanation.length > 20, `Question ${i + 1} must have explanation`);
  assert.ok(q.hint && q.hint.length > 10, `Question ${i + 1} must have hint`);
}
console.log("  ✅ All 10 questions verified in correct sequence with hints and explanations.");

// 2. Question Types Verification
console.log("\n2. Verifying Question Formats...");
const singleSelectQuestions = cybersecurityQuizQuestions.filter((q) => q.type === "single-select");
const multiSelectQuestions = cybersecurityQuizQuestions.filter((q) => q.type === "multi-select");
const trueFalseQuestions = cybersecurityQuizQuestions.filter((q) => q.type === "true-false");

assert.strictEqual(singleSelectQuestions.length, 7, "Questions 1-7 must be single-select");
assert.strictEqual(multiSelectQuestions.length, 1, "Question 8 must be multi-select");
assert.strictEqual(trueFalseQuestions.length, 2, "Questions 9 and 10 must be true-false");
console.log("  ✅ Formats verified: 7 Single-Select, 1 Multi-Select, 2 True/False.");

// 3. Question 8 Multi-Select Rule Verification
console.log("\n3. Testing Multi-Select Rigorous Scoring (Question 8)...");
const q8 = cybersecurityQuizQuestions[7]; // Question 8 (0-indexed 7)
assert.strictEqual(q8.id, 8);
assert.deepStrictEqual(q8.correctAnswers, ["A", "B", "C"]);

// Exact match -> Correct
const q8Exact = evaluateAnswer(q8, ["A", "B", "C"]);
assert.strictEqual(q8Exact.isCorrect, true, "Selecting A, B, and C must be awarded credit");

// Permutation of order -> Correct
const q8Order = evaluateAnswer(q8, ["C", "A", "B"]);
assert.strictEqual(q8Order.isCorrect, true, "Order of selection should not affect correctness");

// Missing one -> Incorrect
const q8Partial = evaluateAnswer(q8, ["A", "B"]);
assert.strictEqual(q8Partial.isCorrect, false, "Partial selection (A, B) must not receive credit");

// Including incorrect option D -> Incorrect
const q8WithD = evaluateAnswer(q8, ["A", "B", "C", "D"]);
assert.strictEqual(q8WithD.isCorrect, false, "Selecting A, B, C, and D must not receive credit");

// Only incorrect option D -> Incorrect
const q8OnlyD = evaluateAnswer(q8, ["D"]);
assert.strictEqual(q8OnlyD.isCorrect, false, "Selecting only D must not receive credit");

// Empty selection -> Incorrect
const q8Empty = evaluateAnswer(q8, []);
assert.strictEqual(q8Empty.isCorrect, false, "Empty selection must be incorrect");

console.log("  ✅ Multi-select rule verified: credit awarded ONLY when selecting A, B, C and not D.");

// 4. True/False Questions Verification (Q9 & Q10)
console.log("\n4. Testing True/False Scoring (Question 9 & 10)...");
const q9 = cybersecurityQuizQuestions[8];
assert.strictEqual(q9.id, 9);
assert.deepStrictEqual(q9.correctAnswers, ["False"]);
assert.strictEqual(evaluateAnswer(q9, ["False"]).isCorrect, true, "Q9 False must be correct");
assert.strictEqual(evaluateAnswer(q9, ["True"]).isCorrect, false, "Q9 True must be incorrect");

const q10 = cybersecurityQuizQuestions[9];
assert.strictEqual(q10.id, 10);
assert.deepStrictEqual(q10.correctAnswers, ["True"]);
assert.strictEqual(evaluateAnswer(q10, ["True"]).isCorrect, true, "Q10 True must be correct");
assert.strictEqual(evaluateAnswer(q10, ["False"]).isCorrect, false, "Q10 False must be incorrect");
console.log("  ✅ True/False answers verified: Q9 is False, Q10 is True.");

// 5. Single-Select Questions (Q1-Q7) Verification
console.log("\n5. Testing Single-Select Answers (Q1 - Q7)...");
for (let i = 0; i < 7; i++) {
  const q = cybersecurityQuizQuestions[i];
  assert.deepStrictEqual(q.correctAnswers, ["A"], `Question ${q.id} correct answer must be A`);
  assert.strictEqual(evaluateAnswer(q, ["A"]).isCorrect, true, `Question ${q.id} selecting A must be correct`);
  assert.strictEqual(evaluateAnswer(q, ["B"]).isCorrect, false, `Question ${q.id} selecting B must be incorrect`);
  assert.strictEqual(evaluateAnswer(q, ["C"]).isCorrect, false, `Question ${q.id} selecting C must be incorrect`);
  assert.strictEqual(evaluateAnswer(q, ["D"]).isCorrect, false, `Question ${q.id} selecting D must be incorrect`);
}
console.log("  ✅ Questions 1 through 7 verified: Option A is correct, B/C/D incorrect.");

// 6. Tier Feedback Messages
console.log("\n6. Verifying Score Tier Feedback Messages...");
assert.strictEqual(
  getScoreTier(10).message,
  "Excellent! You have strong cybersecurity instincts."
);
assert.strictEqual(
  getScoreTier(9).message,
  "Excellent! You have strong cybersecurity instincts."
);
assert.strictEqual(
  getScoreTier(8).message,
  "Great job! A few more safety habits will make you even stronger."
);
assert.strictEqual(
  getScoreTier(7).message,
  "Great job! A few more safety habits will make you even stronger."
);
assert.strictEqual(
  getScoreTier(6).message,
  "Good start! Review the explanations to improve your cyber awareness."
);
assert.strictEqual(
  getScoreTier(4).message,
  "Good start! Review the explanations to improve your cyber awareness."
);
assert.strictEqual(
  getScoreTier(3).message,
  "Keep learning! Small cybersecurity habits can make a big difference."
);
assert.strictEqual(
  getScoreTier(0).message,
  "Keep learning! Small cybersecurity habits can make a big difference."
);
console.log("  ✅ All performance tier messages match the user specifications exactly.");

console.log("\n==========================================");
console.log("🎉 ALL CYBERSECURITY QUIZ TESTS PASSED (0 ERRORS)");
console.log("==========================================\n");
