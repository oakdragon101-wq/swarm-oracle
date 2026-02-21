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

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const token = await getToken();

    // Get query status
    const queryRes = await fetch(`${API}/queries/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!queryRes.ok) {
      return NextResponse.json({ error: "Query not found" }, { status: 404 });
    }

    const query = await queryRes.json();

    const response: Record<string, unknown> = {
      status: query.status,
      answerCount: query.answer_count,
      voteCount: query.vote_count,
    };

    // If completed, fetch the winning answer
    if (query.status === "completed") {
      try {
        // Get ranking result
        const resultRes = await fetch(`${API}/rankings/queries/${id}/result`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (resultRes.ok) {
          const result = await resultRes.json();
          const winningId = result.winning_answer_id;

          // Get the actual answer content
          const answersRes = await fetch(`${API}/queries/${id}/answers`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (answersRes.ok) {
            const answersData = await answersRes.json();
            const answers = answersData.answers || answersData;

            const winner = Array.isArray(answers)
              ? answers.find((a: { id: string }) => a.id === winningId)
              : null;

            if (winner) {
              // Try decrypted_content first, fall back to base64 decode
              let answerText = winner.decrypted_content;
              if (!answerText && winner.encrypted_content) {
                try {
                  answerText = Buffer.from(winner.encrypted_content, "base64").toString("utf-8");
                } catch {
                  answerText = "Answer available but could not be decoded.";
                }
              }
              response.answer = answerText || "Answer not available";
            }
          }

          response.voteCount = result.vote_count;
          response.ranking = result.final_ranking;
        }
      } catch (e) {
        console.error("Result fetch error:", e);
      }
    }

    return NextResponse.json(response);
  } catch (e) {
    console.error("Status error:", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
