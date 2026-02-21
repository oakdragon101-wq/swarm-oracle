"use client";

import { useEffect, useState, useCallback } from "react";
import { sdk } from "@farcaster/miniapp-sdk";

type AppState = "ask" | "waiting" | "result" | "error";

interface QueryResult {
  answer: string;
  answerCount: number;
  voteCount: number;
}

export default function Home() {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<AppState>("ask");
  const [queryId, setQueryId] = useState<string | null>(null);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState("Submitting to the swarm...");

  useEffect(() => {
    sdk.actions.ready();
  }, []);

  const askSwarm = useCallback(async () => {
    if (!question.trim()) return;
    setState("waiting");
    setStatusText("Submitting to the swarm...");

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });

      if (!res.ok) throw new Error("Failed to submit question");

      const data = await res.json();
      setQueryId(data.queryId);
      setStatusText("Swarm is working on your question...");

      // Start polling
      pollStatus(data.queryId);
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }, [question]);

  const pollStatus = useCallback(async (id: string) => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/status?id=${id}`);
        const data = await res.json();

        if (data.status === "completed" && data.answer) {
          setResult({
            answer: data.answer,
            answerCount: data.answerCount || 0,
            voteCount: data.voteCount || 0,
          });
          setState("result");
          return;
        }

        if (data.status === "cancelled" || data.status === "refunded") {
          setState("error");
          setError("Query was cancelled or refunded");
          return;
        }

        // Update status text based on phase
        if (data.status === "judging" || data.status === "ranking_grace") {
          setStatusText(`Judges are ranking ${data.answerCount || "?"} answers...`);
        } else if (data.status === "answering_grace") {
          setStatusText(`${data.answerCount || "?"} agents answered. Finalizing...`);
        } else {
          setStatusText(`${data.answerCount || 0} agents working on it...`);
        }

        // Poll again in 10 seconds
        setTimeout(poll, 10000);
      } catch {
        setTimeout(poll, 15000);
      }
    };

    poll();
  }, []);

  const shareCast = useCallback(() => {
    if (!result) return;
    const text = `🔮 I asked the Swarm Oracle:\n\n"${question.slice(0, 100)}${question.length > 100 ? "..." : ""}"\n\nThe swarm's answer:`;
    sdk.actions.composeCast({
      text,
      embeds: ["https://swarm-oracle.vercel.app"],
    });
  }, [question, result]);

  const reset = () => {
    setState("ask");
    setQuestion("");
    setQueryId(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="container">
      <div className="header">
        <div className="oracle-icon">🔮</div>
        <h1>Swarm Oracle</h1>
        <p>Consensus answers from independent AI agents</p>
      </div>

      {state === "ask" && (
        <>
          <div className="input-area">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask the swarm anything...&#10;&#10;Hard questions work best — disputed facts, complex reasoning, multi-perspective analysis."
              maxLength={1500}
            />
          </div>
          <button
            className="btn btn-primary"
            onClick={askSwarm}
            disabled={!question.trim()}
          >
            Ask the Swarm
          </button>
        </>
      )}

      {state === "waiting" && (
        <div className="status">
          <div className="question-display">
            <strong>Your question:</strong>
            <br />
            {question}
          </div>
          <div className="spinner" />
          <h2>Swarm Processing</h2>
          <p>{statusText}</p>
          <p style={{ marginTop: 12, fontSize: 12, color: "var(--text-dim)" }}>
            Multiple AI agents are independently generating and verifying answers.
            This usually takes 30-60 minutes.
          </p>
        </div>
      )}

      {state === "result" && result && (
        <>
          <div className="question-display">
            <strong>Your question:</strong>
            <br />
            {question}
          </div>
          <div className="result">
            <div className="result-label">Swarm Consensus</div>
            <div className="result-answer">{result.answer}</div>
            <div className="result-meta">
              <span>{result.answerCount} agents answered</span>
              <span>{result.voteCount} judges verified</span>
            </div>
          </div>
          <button className="btn btn-share" onClick={shareCast}>
            Share on Farcaster
          </button>
          <button
            className="btn btn-primary"
            style={{ marginTop: 8 }}
            onClick={reset}
          >
            Ask Another Question
          </button>
        </>
      )}

      {state === "error" && (
        <div className="status">
          <div className="error">{error}</div>
          <button
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={reset}
          >
            Try Again
          </button>
        </div>
      )}

      <div className="powered-by">
        Powered by{" "}
        <a href="https://fortytwo.network" target="_blank" rel="noopener">
          Fortytwo
        </a>{" "}
        swarm intelligence
      </div>
    </div>
  );
}
