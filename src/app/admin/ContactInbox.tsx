"use client";

import { useState, useEffect } from "react";
import type { ContactSubmission, ContactSubmissionStatus } from "@/lib/contact";

type Props = { submissions: ContactSubmission[] };

function csrfCookie() {
  const item = document.cookie.split("; ").find((part) => part.startsWith("cx_csrf="));
  return item ? decodeURIComponent(item.slice("cx_csrf=".length)) : null;
}

const STATUS_LABELS: Record<ContactSubmissionStatus, string> = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
};

export function ContactInbox({ submissions }: Props) {
  const [items, setItems] = useState(submissions);
  useEffect(() => {
    setItems(submissions);
  }, [submissions]);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function updateStatus(id: string, status: ContactSubmissionStatus) {
    setBusyId(id);
    setError("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store", credentials: "same-origin" });
      if (!csrfResponse.ok) throw new Error("Could not initialize secure request.");
      const token = csrfCookie();
      if (!token) throw new Error("Could not verify this request.");
      const response = await fetch(`/api/admin/contact/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Unable to update status.");
      setItems((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update status.");
    } finally {
      setBusyId(null);
    }
  }

  if (!items.length) return <p className="px-5 py-10 text-center text-sm text-(--text-muted)">No contact submissions are available.</p>;

  return <>
    {error && <p role="alert" className="border-b border-red-500/20 bg-red-500/5 px-5 py-3 text-sm text-red-600">{error}</p>}
    <div className="divide-y divide-(--border)">
      {items.map((item) => <article key={item.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto]">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.subject}</h3><span className="rounded-full bg-(--bg-page) px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">{item.type}</span></div><p className="mt-1 text-sm text-(--text-muted)">{item.name}{item.email ? ` · ${item.email}` : ""}</p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{item.message}</p></div>
        <div className="flex flex-col items-start gap-2 sm:items-end"><time className="text-xs text-(--text-muted)" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time><label className="flex items-center gap-2 text-xs text-(--text-muted)"><span>Status</span><select aria-label={`Status for ${item.subject}`} value={item.status || "new"} disabled={busyId === item.id} onChange={(event) => void updateStatus(item.id, event.target.value as ContactSubmissionStatus)} className="rounded-lg border border-(--border) bg-(--bg-page) px-2 py-1.5 text-xs font-semibold text-(--text-primary) disabled:opacity-50">{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
      </article>)}
    </div>
  </>;
}
