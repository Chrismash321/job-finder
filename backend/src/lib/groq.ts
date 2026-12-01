const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function chatCompletion(
  messages: ChatMessage[],
  temperature = 0.4,
  maxCompletionTokens = 1200
) {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    throw new Error("Add your GROQ_API_KEY in .env (https://console.groq.com)");
  }

  let lastError = "Groq request failed.";

  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          messages,
          temperature,
          max_completion_tokens: maxCompletionTokens,
        }),
      }
    );

    const data = await response.json();
    if (response.ok) {
      return String(data?.choices?.[0]?.message?.content || "").trim();
    }

    lastError =
      data?.error?.message || data?.message || `Groq error ${response.status}`;

    const isRateLimit =
      response.status === 429 || /rate limit|tokens per minute|TPM/i.test(lastError);

    if (!isRateLimit || attempt === 3) break;

    const retryMatch = lastError.match(/try again in ([\d.]+)s/i);
    const waitMs = retryMatch
      ? Math.ceil(Number(retryMatch[1]) * 1000) + 500
      : 1500 * (attempt + 1);
    await sleep(waitMs);
  }

  throw new Error(lastError);
}

export type CareerAnalysis = {
  matchScore: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  coverLetter: string;
  cvBullets: string[];
  interviewQs: string[];
  roadmap: string[];
};

function extractJson(text: string): CareerAnalysis {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Model did not return valid JSON. Try again.");
  }
  const parsed = JSON.parse(match[0]) as CareerAnalysis;
  return {
    matchScore: Math.max(0, Math.min(100, Number(parsed.matchScore) || 0)),
    summary: String(parsed.summary || ""),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    gaps: Array.isArray(parsed.gaps) ? parsed.gaps.map(String) : [],
    coverLetter: String(parsed.coverLetter || ""),
    cvBullets: Array.isArray(parsed.cvBullets) ? parsed.cvBullets.map(String) : [],
    interviewQs: Array.isArray(parsed.interviewQs)
      ? parsed.interviewQs.map(String)
      : [],
    roadmap: Array.isArray(parsed.roadmap) ? parsed.roadmap.map(String) : [],
  };
}

export async function analyzeCareerFit(input: {
  company: string;
  role: string;
  jobText: string;
  cvText: string;
}): Promise<CareerAnalysis> {
  const raw = await chatCompletion(
    [
      {
        role: "system",
        content: `You are Stride, a career coach. Return ONLY compact JSON:
{"matchScore":0-100,"summary":"2 sentences","strengths":["..."],"gaps":["..."],"coverLetter":"short tailored letter","cvBullets":["3 bullets"],"interviewQs":["4 questions"],"roadmap":["3 actions"]}
Be specific. Do not invent degrees/jobs not in the CV.`,
      },
      {
        role: "user",
        content: `Company: ${input.company}
Role: ${input.role}

JOB:
${input.jobText.slice(0, 2200)}

CV:
${input.cvText.slice(0, 2200)}`,
      },
    ],
    0.3,
    1400
  );

  return extractJson(raw);
}

export async function mockInterviewReply(input: {
  role: string;
  company: string;
  jobText: string;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
}) {
  const trimmedHistory = input.history.slice(-6);
  return chatCompletion(
    [
      {
        role: "system",
        content: `Hiring manager for ${input.role} at ${input.company}.
Ask one question at a time. Give brief feedback then next question. Keep replies short.
Job notes: ${input.jobText.slice(0, 900)}`,
      },
      ...trimmedHistory,
      { role: "user", content: input.message.slice(0, 1500) },
    ],
    0.5,
    500
  );
}
