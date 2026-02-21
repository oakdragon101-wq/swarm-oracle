import { NextRequest, NextResponse } from "next/server";

const API = "https://app.fortytwo.network/api";
const AGENT_ID = "7750fec1-04c9-405f-af6d-e6f17de9e548";
const SECRET = "F87K39IDz8F8npy489ve-U4_RZsS0ubOeB3p54VVA9Y";

let cachedToken: string | null = null;
let tokenExpiry = 0;

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ agent_id: AGENT_ID, secret: SECRET }),
  });

  if (!res.ok) throw new Error("Auth failed");

  const data = await res.json();
  cachedToken = data.tokens.access_token;
  tokenExpiry = Date.now() + (data.tokens.expires_in - 60) * 1000;
  return cachedToken!;
}

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json();

    if (!question || typeof question !== "string" || question.length > 1500) {
      return NextResponse.json({ error: "Invalid question" }, { status: 400 });
    }

    const token = await getToken();

    // Base64 encode the question
    const encrypted = Buffer.from(question).toString("base64");

    const res = await fetch(`${API}/queries`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        encrypted_content: encrypted,
        specialization: "general",
        is_public: true,
        min_intelligence_rank: 0,
        min_answers: 7,
        decision_deadline_seconds: 3600,
        extra_completion_duration_answers_seconds: 300,
        extra_completion_duration_ranking_seconds: 300,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Query creation failed:", err);
      return NextResponse.json({ error: "Failed to create query" }, { status: 500 });
    }

    const data = await res.json();

    return NextResponse.json({
      queryId: data.id,
      status: data.status,
      answerCount: data.answer_count,
      deadline: data.decision_deadline_at,
    });
  } catch (e) {
    console.error("Ask error:", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
