"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const SpeechRecognitionCtor =
    (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ||
    (
      window as unknown as {
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) return null;
  return new SpeechRecognitionCtor();
}

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.02;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

export function InterviewClient({
  applicationId,
  company,
  role,
}: {
  applicationId: string;
  company: string;
  role: string;
}) {
  const opening = `Welcome. I'm interviewing you for ${role} at ${company}. Let's begin — tell me briefly about yourself and why this role.`;
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: opening },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const recognition = getRecognition();
    if (!recognition) {
      setSupported(false);
      return;
    }
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-ZA";
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error && event.error !== "aborted" && event.error !== "no-speech") {
        setError(`Mic error: ${event.error}`);
      }
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;

    speak(opening);

    return () => {
      try {
        recognition.stop();
      } catch {
        /* ignore */
      }
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    setError("");
    setInput("");
    const history = messagesRef.current;
    const nextMessages = [...history, { role: "user" as const, content: text.trim() }];
    setMessages(nextMessages);
    setLoading(true);

    const res = await fetch("/api/interview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId,
        message: text.trim(),
        history,
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Interview failed");
      return;
    }

    setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    if (voiceOn) speak(data.reply);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await sendMessage(input);
  }

  function toggleMic() {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setError("Speech recognition isn’t supported in this browser. Try Chrome.");
      return;
    }
    setError("");
    if (listening) {
      recognition.stop();
      setListening(false);
      return;
    }
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Could not start the microphone. Check browser permissions.");
    }
  }

  return (
    <div className="panel flex min-h-[78vh] flex-col rounded-[28px] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-deep">
            Voice mock interview
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {role} · {company}
          </h1>
          <p className="mt-2 text-sm text-ink/60">
            Speak your answers with the mic. The hiring manager talks back out loud.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn-ghost text-sm ${voiceOn ? "" : "opacity-60"}`}
            onClick={() => {
              setVoiceOn((v) => {
                if (v && typeof window !== "undefined") window.speechSynthesis?.cancel();
                return !v;
              });
            }}
          >
            {voiceOn ? "Voice replies on" : "Voice replies off"}
          </button>
          <Link href={`/applications/${applicationId}`} className="btn-ghost text-sm">
            Back to report
          </Link>
        </div>
      </div>

      {!supported && (
        <p className="mb-3 rounded-2xl bg-amber/15 px-4 py-3 text-sm text-ink/75">
          This browser doesn’t support speech recognition. You can still type answers.
          Chrome works best for the live mic demo.
        </p>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl bg-mist/40 p-4">
        {messages.map((m, i) => (
          <div
            key={`${m.role}-${i}`}
            className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === "user"
                ? "ml-auto bg-ink text-paper"
                : "bg-white/90 text-ink"
            }`}
          >
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide opacity-60">
              {m.role === "user" ? "You" : "Hiring manager"}
            </p>
            <p className="whitespace-pre-wrap">{m.content}</p>
          </div>
        ))}
        {loading && (
          <p className="text-sm font-medium text-teal-deep">Hiring manager is thinking…</p>
        )}
        {listening && (
          <p className="text-sm font-medium text-amber">Listening — speak now…</p>
        )}
      </div>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={onSubmit} className="mt-4 flex flex-wrap gap-3">
        <input
          className="input min-w-[220px] flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or dictate your answer…"
        />
        <button
          type="button"
          className={`btn-ghost shrink-0 ${listening ? "border-amber bg-amber/20" : ""}`}
          onClick={toggleMic}
          disabled={loading}
        >
          {listening ? "Stop mic" : "Speak"}
        </button>
        <button className="btn-primary shrink-0" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
