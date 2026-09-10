import React, { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";
import { SectionHeading, Reveal } from "./Reveal.jsx";

const MAX_LEN = 2000;

export default function FeedbackSection() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !message.trim() || sending) return;

    setSending(true);
    setError("");
    const { error: submitError } = await supabase.functions.invoke("messages", {
      body: { action: "submit", email, message },
    });
    setSending(false);

    if (submitError) {
      setError("We couldn't send your message. Please try again.");
      return;
    }

    setSent(true);
    setEmail("");
    setMessage("");
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <section className="max-w-3xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="Advice / Concerns"
        title="Share your thoughts with us"
        description="Send suggestions, concerns, or ideas directly to the team. Your email is required so we can follow up if needed."
      />

      <Reveal>
        <form onSubmit={submit} className="bg-white rounded-2xl border border-maroon-100 shadow-sm p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-maroon-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-maroon-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-saffron-400"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-maroon-700">Advice or concern</label>
            <textarea
              required
              maxLength={MAX_LEN}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              className="mt-1 w-full rounded-lg border border-maroon-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-saffron-400"
            />
            <p className="text-xs text-maroon-400 text-right mt-1">{message.length} / {MAX_LEN}</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-maroon-800 text-white font-semibold hover:bg-maroon-900 transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sent ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            {sent ? "Sent - thank you!" : sending ? "Sending..." : "Send Message"}
          </button>
        </form>
      </Reveal>
    </section>
  );
}
