"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Tag,
  User,
} from "lucide-react";
import { EMPTY_PORTFOLIO_DATA } from "@/lib/default-data";
import type { PortfolioData } from "@/lib/types";
import { SocialLinks } from "./SocialLinks";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white/90 py-2.5 pr-4 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950/90 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20";

const labelClass =
  "mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300";

export function ContactView() {
  const [data, setData] = useState<PortfolioData>(EMPTY_PORTFOLIO_DATA);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/portfolio", { cache: "no-store" })
      .then((res) => res.json())
      .then((res: { data?: PortfolioData }) => {
        if (active && res.data) {
          setData(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingInfo(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasContactInfo = Boolean(data.email || data.mobile || data.location);
  const hasSocialLinks = Object.values(data.socialLinks).some((url) =>
    Boolean(url?.trim())
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setStatus({
          type: "error",
          message: json.error ?? "Failed to send message. Please try again.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: json.message ?? "Your message has been sent successfully!",
      });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setStatus({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4.5rem)] max-w-xl items-center px-3 py-6 sm:px-6 sm:py-12">
      <div className="relative w-full">
        {/* Subtle ambient glow matching profile cards */}
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-indigo-500 via-cyan-400 to-fuchsia-500 opacity-15 blur-2xl dark:opacity-20"
        />

        <div className="relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-2xl shadow-slate-200/60 backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-none">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-600 via-cyan-500 to-fuchsia-500"
          />

          {/* Card Header */}
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
              <MessageSquare className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Contact{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent dark:from-cyan-400 dark:to-indigo-400">
                Me
              </span>
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Have a question or project in mind? Send me a message below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {status && (
              <div
                className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
                  status.type === "success"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
                }`}
              >
                {status.type === "success" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{status.message}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className={labelClass}>
                  Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    placeholder="Your name"
                    onChange={(e) => setName(e.target.value)}
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-email" className={labelClass}>
                  Email *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    placeholder="you@example.com"
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className={labelClass}>
                Subject
              </label>
              <div className="relative">
                <Tag className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="contact-subject"
                  type="text"
                  maxLength={200}
                  value={subject}
                  placeholder="What is this about?"
                  onChange={(e) => setSubject(e.target.value)}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className={labelClass}>
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                maxLength={5000}
                value={message}
                placeholder="Write your message here..."
                onChange={(e) => setMessage(e.target.value)}
                className={`${inputClass} resize-y pl-4`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.01] hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>

          {(loadingInfo || hasContactInfo || hasSocialLinks) && (
            <div className="mt-6 space-y-4 border-t border-slate-200/80 pt-5 dark:border-slate-800/80">
              {loadingInfo ? (
                <div
                  aria-label="Loading contact information"
                  className="animate-pulse space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <div className="h-8 w-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-8 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-8 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              ) : (
                <>
                  {hasContactInfo && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {data.email && (
                        <a
                          href={`mailto:${data.email}`}
                          className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-cyan-400"
                        >
                          <Mail className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                          <span className="truncate">{data.email}</span>
                        </a>
                      )}
                      {data.mobile && (
                        <a
                          href={`tel:${data.mobile}`}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-cyan-400"
                        >
                          <Phone className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                          <span>{data.mobile}</span>
                        </a>
                      )}
                      {data.location && (
                        <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-950/60">
                          <MapPin className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                          <span>{data.location}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {hasSocialLinks && (
                    <div className="flex justify-center">
                      <SocialLinks links={data.socialLinks} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
