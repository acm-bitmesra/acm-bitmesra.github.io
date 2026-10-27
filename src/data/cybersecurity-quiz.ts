export type QuestionType = "single-select" | "multi-select" | "true-false";

export interface QuizOption {
  id: string; // "A", "B", "C", "D" or "True", "False"
  text: string;
}

export interface QuizQuestion {
  id: number;
  category: string;
  type: QuestionType;
  question: string;
  options: QuizOption[];
  correctAnswers: string[];
  explanation: string;
  hint: string;
}

export const cybersecurityQuizQuestions: QuizQuestion[] = [
  {
    id: 1,
    category: "Recognizing Phishing",
    type: "single-select",
    question:
      "You receive an unexpected message claiming your bank account will be blocked unless you sign in using its link. What should you do?",
    options: [
      { id: "A", text: "Open the bank’s official app or website yourself." },
      { id: "B", text: "Click the link after checking the logo." },
      { id: "C", text: "Reply with your account details for verification." },
      { id: "D", text: "Forward the message to friends to check it." },
    ],
    correctAnswers: ["A"],
    explanation:
      "Going directly to the official app or website avoids relying on a potentially fraudulent link. Fake messages can copy real logos, and forwarding suspicious messages may spread harmful links.",
    hint: "Think about how you can reach the organization without depending on the message you received.",
  },
  {
    id: 2,
    category: "Strong Passwords",
    type: "single-select",
    question: "Which is the best choice for securing an online account with a password?",
    options: [
      { id: "A", text: "A long, unique passphrase not used elsewhere." },
      { id: "B", text: "Your name followed by your birth year." },
      { id: "C", text: "The same complex password for every account." },
      { id: "D", text: "A short, familiar word with an exclamation mark." },
    ],
    correctAnswers: ["A"],
    explanation:
      "A long, unique password makes guessing harder and reduces the risk that a password leaked from one service will compromise other accounts.",
    hint: "Consider both how difficult the password is to guess and whether it is used anywhere else.",
  },
  {
    id: 3,
    category: "Public Wi-Fi Safety",
    type: "single-select",
    question:
      "You need to access your bank account while connected to public Wi-Fi. Which is the safer choice?",
    options: [
      { id: "A", text: "Switch to mobile data or another trusted connection." },
      { id: "B", text: "Use any hotspot with a strong signal." },
      { id: "C", text: "Trust the network if it has a familiar name." },
      { id: "D", text: "Disable security warnings if the page will not load." },
    ],
    correctAnswers: ["A"],
    explanation:
      "Mobile data or a trusted connection reduces the risks associated with an untrusted public hotspot. A strong signal or familiar network name does not guarantee safety.",
    hint: "Choose the connection over which you have more control and trust.",
  },
  {
    id: 4,
    category: "Two-Factor Authentication",
    type: "single-select",
    question: "What does two-factor authentication (2FA) do?",
    options: [
      { id: "A", text: "Adds another verification step beyond the password." },
      { id: "B", text: "Automatically changes your password every day." },
      { id: "C", text: "Encrypts every file on your device." },
      { id: "D", text: "Prevents every possible cyberattack." },
    ],
    correctAnswers: ["A"],
    explanation:
      "2FA requires an additional authentication factor, such as an authenticator code or security key. It improves security but cannot prevent every attack.",
    hint: "Think about what happens after you enter your usual login credentials.",
  },
  {
    id: 5,
    category: "Physical Device Security",
    type: "single-select",
    question:
      "You leave your laptop unattended in a college lab for a few minutes. What should you do first?",
    options: [
      { id: "A", text: "Lock the screen." },
      { id: "B", text: "Leave it open because you will return soon." },
      { id: "C", text: "Turn the brightness all the way down." },
      { id: "D", text: "Close only the browser window." },
    ],
    correctAnswers: ["A"],
    explanation:
      "Locking the screen helps prevent other people from accessing your open session while you are away.",
    hint: "Choose the action that prevents immediate access while you are away.",
  },
  {
    id: 6,
    category: "Security Updates",
    type: "single-select",
    question: "Why should you install operating system and software security updates?",
    options: [
      { id: "A", text: "They can fix known security vulnerabilities." },
      { id: "B", text: "They guarantee that your device can never get malware." },
      { id: "C", text: "They remove the need for strong passwords." },
      { id: "D", text: "They make every downloaded file trustworthy." },
    ],
    correctAnswers: ["A"],
    explanation:
      "Security updates often patch weaknesses attackers could otherwise exploit. Updates are important, but they do not replace other security practices.",
    hint: "Software developers sometimes discover weaknesses after a product is released.",
  },
  {
    id: 7,
    category: "Unknown USB Drives",
    type: "single-select",
    question: "You find an unknown USB drive lying in your college lab. What is the safest action?",
    options: [
      { id: "A", text: "Give it to an appropriate staff member without connecting it." },
      { id: "B", text: "Plug it into your laptop to identify its owner." },
      { id: "C", text: "Connect it to a friend's computer instead." },
      { id: "D", text: "Open its files after turning off security software." },
    ],
    correctAnswers: ["A"],
    explanation:
      "Handing the drive to an appropriate staff member avoids exposing your device or another person's device to potentially malicious content.",
    hint: "Think about how to handle an unknown device without exposing any computer to it.",
  },
  {
    id: 8,
    category: "Suspicious Messages",
    type: "multi-select",
    question:
      "Which of the following can be warning signs of a suspicious message? Select every correct answer.",
    options: [
      { id: "A", text: "It pressures you to act immediately." },
      { id: "B", text: "The sender address slightly differs from the official address." },
      { id: "C", text: "An unexpected link asks you to enter your password." },
      { id: "D", text: "It uses your first name in the greeting." },
    ],
    correctAnswers: ["A", "B", "C"],
    explanation:
      "Urgent pressure, lookalike sender addresses, and unexpected requests for passwords are warning signs. A message using your first name is not, by itself, evidence that it is suspicious.",
    hint: "Evaluate the sender, the pressure in the message, and what the message asks you to do.",
  },
  {
    id: 9,
    category: "OTP Safety",
    type: "true-false",
    question:
      "A person calling and claiming to be from your bank can be trusted with your one-time password (OTP) if they know your full name.",
    options: [
      { id: "True", text: "True" },
      { id: "False", text: "False" },
    ],
    correctAnswers: ["False"],
    explanation:
      "Knowing your name does not prove the caller's identity. Never disclose your OTP to someone who calls you.",
    hint: "Personal information that a caller knows is not reliable proof of who they are.",
  },
  {
    id: 10,
    category: "Backups",
    type: "true-false",
    question:
      "Keeping an up-to-date backup separate from your main device can help you recover files if the device is lost or damaged.",
    options: [
      { id: "True", text: "True" },
      { id: "False", text: "False" },
    ],
    correctAnswers: ["True"],
    explanation:
      "A separate, up-to-date backup provides another copy of your files if the original becomes unavailable, provided the backup is accessible and usable.",
    hint: "Think about what would happen if the only copy of an important file disappeared.",
  },
];

export function evaluateAnswer(
  question: QuizQuestion,
  selectedAnswers: string[]
): { isCorrect: boolean; feedbackMessage: string } {
  if (!selectedAnswers || selectedAnswers.length === 0) {
    return { isCorrect: false, feedbackMessage: "No answer selected." };
  }

  if (question.type === "multi-select") {
    const correctSet = new Set(question.correctAnswers);
    const selectedSet = new Set(selectedAnswers);

    const hasAllCorrect = question.correctAnswers.every((ans) => selectedSet.has(ans));
    const hasNoIncorrect = selectedAnswers.every((ans) => correctSet.has(ans));

    const isCorrect = hasAllCorrect && hasNoIncorrect && selectedAnswers.length === question.correctAnswers.length;

    if (isCorrect) {
      return {
        isCorrect: true,
        feedbackMessage: "Correct! You successfully identified all warning signs.",
      };
    }

    if (hasAllCorrect && !hasNoIncorrect) {
      return {
        isCorrect: false,
        feedbackMessage:
          "Incorrect: You selected all valid warning signs, but also included an option that is not a warning sign.",
      };
    }

    return {
      isCorrect: false,
      feedbackMessage:
        "Incorrect: Multi-select questions require selecting all correct warning signs without selecting non-warning signs.",
    };
  }

  // Single-select or True/False
  const isCorrect =
    selectedAnswers.length === 1 && selectedAnswers[0] === question.correctAnswers[0];

  return {
    isCorrect,
    feedbackMessage: isCorrect
      ? "Correct! Well reasoned."
      : `Incorrect. The correct answer is ${question.correctAnswers.join(", ")}.`,
  };
}

export function getScoreTier(score: number): {
  badge: string;
  title: string;
  message: string;
  colorClass: string;
} {
  if (score >= 9) {
    return {
      badge: "Cyber Sentinel",
      title: "Excellent Instincts",
      message: "Excellent! You have strong cybersecurity instincts.",
      colorClass: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    };
  }
  if (score >= 7) {
    return {
      badge: "Security Aware",
      title: "Great Job",
      message: "Great job! A few more safety habits will make you even stronger.",
      colorClass: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
    };
  }
  if (score >= 4) {
    return {
      badge: "Apprentice Defender",
      title: "Good Start",
      message: "Good start! Review the explanations to improve your cyber awareness.",
      colorClass: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    };
  }
  return {
    badge: "Cyber Scout",
    title: "Keep Learning",
    message: "Keep learning! Small cybersecurity habits can make a big difference.",
    colorClass: "text-rose-400 border-rose-500/30 bg-rose-500/10",
  };
}
