import env from "../../config/env.js";
import { ai } from "../../config/gemini.js";
import { FAQS, type Faq } from "./faqs.js";

const OFF_TOPIC_REPLY =
  "I'm Vena's blood donation assistant, so I can only help with blood donation and using the Vena platform. Try asking about donation eligibility, how to prepare or recover, creating a donation request, finding a donor, volunteer/admin roles, or community funding.";

const TOPIC_KEYWORDS = [
  "blood",
  "donor",
  "donate",
  "donation",
  "transfus",
  "eligib",
  "hemoglobin",
  "haemoglobin",
  "plasma",
  "platelet",
  "hospital",
  "patient",
  "recipient",
  "vena",
  "volunteer",
  "admin",
  "funding",
  "fund",
  "register",
  "sign up",
  "profile",
  "account",
  "request",
  "a+",
  "a-",
  "ab+",
  "ab-",
  "b+",
  "b-",
  "o+",
  "o-",
];

const STOP_WORDS = new Set([
  "what", "how", "can", "i", "the", "a", "an", "do", "does", "is", "are",
  "to", "for", "of", "in", "on", "my", "me", "should", "will", "it", "this",
  "that", "and", "or", "be", "am", "you", "your", "please", "tell", "about",
]);

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (text: string) =>
  normalize(text)
    .split(" ")
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

/**
 * Scores every FAQ against the message (keyword phrases + question-token
 * overlap). Returns the best FAQ once it passes the match threshold.
 */
export const findMatchingFaq = (message: string): Faq | null => {
  const normalizedMessage = normalize(message);
  const messageTokens = new Set(tokenize(message));

  let best: { faq: Faq; score: number } | null = null;

  for (const faq of FAQS) {
    let score = 0;

    for (const keyword of faq.keywords) {
      if (normalizedMessage.includes(normalize(keyword))) {
        score += 3;
      }
    }

    for (const token of tokenize(faq.question)) {
      if (messageTokens.has(token)) score += 1;
    }

    if (!best || score > best.score) {
      best = { faq, score };
    }
  }

  // A single strong keyword phrase, or solid question overlap, is enough.
  return best && best.score >= 3 ? best.faq : null;
};

export const isOnTopic = (message: string): boolean => {
  if (findMatchingFaq(message)) return true;
  const lower = message.toLowerCase();
  return TOPIC_KEYWORDS.some((keyword) => lower.includes(keyword));
};

const buildFaqContext = () =>
  FAQS.map((faq) => `Q: ${faq.question}\nA: ${faq.answer}`).join("\n\n---\n\n");

/**
 * Answers a chat message:
 * 1. FAQ match -> Gemini answers grounded strictly in that FAQ (FAQ text
 *    returned directly if Gemini is unavailable).
 * 2. Off-topic -> canned refusal, Gemini is never called.
 * 3. On-topic general question -> Gemini with the full FAQ base as context.
 */
export const getChatReply = async (message: string): Promise<string> => {
  const faq = findMatchingFaq(message);

  if (!faq && !isOnTopic(message)) {
    return OFF_TOPIC_REPLY;
  }

  const model = env.GEMINI_AI_MODEL || "gemini-2.5-flash";
  const instructions = faq
    ? [
        "You are Vena Blood Network's AI Blood Donation Assistant.",
        "The user matched this internal FAQ. Answer using ONLY the FAQ response below as your source: keep its facts and wording as close as possible, rephrasing only lightly for clarity. Do not add new medical, platform, or eligibility claims that are not in the FAQ.",
        "Never provide a medical diagnosis and never guarantee someone's eligibility; screening by medical professionals decides.",
        "Answer in the same language as the user (Bangla if the user writes in Bangla).",
        "",
        "FAQ:",
        `Q: ${faq.question}`,
        `A: ${faq.answer}`,
        "",
        `User question: ${message}`,
      ].join("\n")
    : [
        "You are Vena Blood Network's AI Blood Donation Assistant.",
        "Answer only questions about blood donation (eligibility, preparation, aftercare, the donation process, blood groups) and using the Vena platform (registration, donation requests, finding donors, statuses, funding, volunteer/admin roles, profile).",
        "Use the internal FAQ knowledge below as your authoritative source for Vena-specific facts. Do not invent donor availability, hospital information, platform features, or prices/fees that are not in the FAQ.",
        "Never provide a medical diagnosis and never guarantee that someone is eligible to donate blood; formal screening by medical professionals decides. For medical emergencies, advise contacting emergency medical services.",
        "Be friendly, helpful and professional. Keep answers simple and easy to understand, formatted in Markdown when helpful (bold key points, bullet lists). Answer in the same language as the user (Bangla if the user writes in Bangla).",
        "If a question is unrelated to blood donation or the Vena platform, politely explain your role instead of answering it.",
        "",
        "Internal FAQ knowledge:",
        buildFaqContext(),
        "",
        `User question: ${message}`,
      ].join("\n");

  try {
    const interaction = await ai.interactions.create({
      model,
      input: instructions,
    });
    const reply = interaction.output_text;
    if (reply) return reply;
    throw new Error("Gemini did not generate a response.");
  } catch (error) {
    // FAQ fallback: still answer the matched FAQ exactly, no invention.
    if (faq) return faq.answer;
    throw error;
  }
};

export const ChatService = {
  findMatchingFaq,
  isOnTopic,
  getChatReply,
};
