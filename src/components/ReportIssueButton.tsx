"use client";

import { useState } from "react";
import { MessageSquareWarning, CheckCircle2 } from "lucide-react";

export function ReportIssueButton({ orderRef }: { orderRef: string }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(`Issue with order ${orderRef}`);
  const [body, setBody] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body, priority: "medium" }),
      });
      if (res.status === 401) {
        setError("Please sign in to submit a support ticket.");
        return;
      }
      if (!res.ok) {
        setError("Could not submit support ticket.");
        return;
      }
      setSubmitted(true);
      setBody("");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-[#F6F6F7] p-4 text-xs font-semibold text-[#090E1A]">
        <CheckCircle2 className="h-4 w-4 text-[#B17C27]" />
        Support ticket submitted. Our team will respond shortly.
      </div>
    );
  }

  return (
    <div className="mt-6">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-[#F6F6F7]"
        >
          <MessageSquareWarning className="h-3.5 w-3.5 text-[#B17C27]" />
          Report an Issue with this Order
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-neutral-200 bg-[#F6F6F7] p-4 text-left"
        >
          <p className="text-xs font-bold text-[#090E1A]">Open Support Ticket</p>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg bg-white px-3 py-2 text-xs text-[#090E1A] focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
          />
          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Describe the issue (delivery delay, wrong item, payment)..."
            className="w-full rounded-lg bg-white p-3 text-xs text-[#090E1A] focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
          />
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white"
            >
              {loading ? "Submitting..." : "Submit Ticket"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-600"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
