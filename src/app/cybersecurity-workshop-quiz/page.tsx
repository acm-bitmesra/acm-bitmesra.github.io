import type { Metadata } from "next";
import { CybersecurityQuizClient } from "./quiz-client";

export const metadata: Metadata = {
  title: "Cybersecurity Common Sense Quiz | ACM BIT Mesra",
  description:
    "Test your cyber safety instincts with ACM BIT Mesra's 10-question interactive Cybersecurity Awareness workshop quiz. Spot phishing, defend passwords, and evaluate your cyber instincts.",
  keywords: [
    "Cybersecurity Quiz",
    "ACM BIT Mesra",
    "Cyber Safety Workshop",
    "Phishing Awareness",
    "Two-Factor Authentication",
    "Security Best Practices",
  ],
  openGraph: {
    title: "Cybersecurity Common Sense Quiz — ACM BIT Mesra",
    description:
      "Test your cyber safety instincts. Can you spot the risks before they catch you? 10-question interactive cybersecurity awareness workshop quiz.",
    type: "website",
    url: "https://acmbitm.campsy.app/cybersecurity-workshop-quiz",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cybersecurity Common Sense Quiz — ACM BIT Mesra",
    description:
      "Test your cyber safety instincts. Can you spot the risks before they catch you? 10-question interactive cybersecurity awareness workshop quiz.",
  },
};

export default function CybersecurityWorkshopQuizPage() {
  return <CybersecurityQuizClient />;
}
