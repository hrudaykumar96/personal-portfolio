"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Download, Mail, MapPin, Phone } from "lucide-react";
import { EMPTY_PORTFOLIO_DATA } from "@/lib/default-data";
import { generateResumePdf } from "@/lib/generate-resume-pdf";
import type { PortfolioData } from "@/lib/types";
import { SocialLinks } from "./SocialLinks";
import { TypewriterRoles } from "./TypewriterRoles";

export function HomeView() {
  const [data, setData] = useState<PortfolioData>(EMPTY_PORTFOLIO_DATA);
  const [loading, setLoading] = useState(true);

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
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid w-full animate-pulse items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="mx-auto h-7 w-40 rounded-full bg-slate-200 lg:mx-0 dark:bg-slate-800" />
            <div className="mx-auto h-12 w-3/4 rounded-2xl bg-slate-200 lg:mx-0 dark:bg-slate-800" />
            <div className="mx-auto h-8 w-1/2 rounded-xl bg-slate-200 lg:mx-0 dark:bg-slate-800" />
            <div className="mx-auto h-16 w-full max-w-xl rounded-2xl bg-slate-200 lg:mx-0 dark:bg-slate-800" />
          </div>
          <div className="order-first flex justify-center lg:order-last lg:col-span-5">
            <div className="h-44 w-44 rounded-full bg-slate-200 sm:h-64 sm:w-64 lg:h-80 lg:w-80 dark:bg-slate-800" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Content */}
        <div className="space-y-6 text-center lg:col-span-7 lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-indigo-700 backdrop-blur dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Welcome to my portfolio</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              {data.name ? (
                <>
                  Hi, I&apos;m{" "}
                  <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent dark:from-cyan-400 dark:to-indigo-400">
                    {data.name}
                  </span>
                </>
              ) : (
                "Welcome"
              )}
            </h1>
            {data.roles.length > 0 && (
              <TypewriterRoles prefix={data.taglinePrefix} roles={data.roles} />
            )}
          </div>

          {data.headline && (
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-lg lg:mx-0 dark:text-slate-300">
              {data.headline}
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-2.5 text-xs sm:gap-3 sm:text-sm text-slate-600 lg:justify-start dark:text-slate-300">
            {data.email && (
              <a
                href={`mailto:${data.email}`}
                className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 backdrop-blur transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <Mail className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                <span className="truncate">{data.email}</span>
              </a>
            )}
            {data.mobile && (
              <a
                href={`tel:${data.mobile}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 backdrop-blur transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <Phone className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                <span>{data.mobile}</span>
              </a>
            )}
            {data.location && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                <MapPin className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                <span>{data.location}</span>
              </span>
            )}
          </div>

          <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center lg:justify-start">
            <Link
              href="/about"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.02] hover:shadow-indigo-500/40"
            >
              <span>About Me</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            {data.name && (
              <button
                type="button"
                onClick={() => generateResumePdf(data)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-cyan-400 dark:hover:text-cyan-400"
              >
                <Download className="h-4 w-4" />
                <span>Download Resume</span>
              </button>
            )}
          </div>

          <div className="flex flex-col items-center pt-2 lg:items-start">
            <p className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Connect with me
            </p>
            <SocialLinks links={data.socialLinks} />
          </div>
        </div>

        {/* Right Profile Image (first on mobile) */}
        <div className="order-first flex justify-center lg:order-last lg:col-span-5">
          <div className="relative animate-float-slow">
            <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-indigo-500 via-cyan-400 to-fuchsia-500 opacity-65 blur-2xl dark:opacity-50" />
            <div
              aria-hidden="true"
              className="animate-spin-slow absolute -inset-3 rounded-full border border-dashed border-indigo-400/50 dark:border-cyan-400/40"
            />
            <div className="relative rounded-full bg-gradient-to-tr from-indigo-500 via-cyan-400 to-fuchsia-500 p-1.5 shadow-2xl">
              <div className="h-44 w-44 overflow-hidden rounded-full bg-slate-200 ring-4 ring-white/80 sm:h-64 sm:w-64 lg:h-80 lg:w-80 dark:bg-slate-900 dark:ring-slate-950/80">
                {data.profileImageUrl ? (
                  <img
                    src={data.profileImageUrl}
                    alt={data.name || "Profile"}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-5xl font-bold text-slate-500">
                    {data.name ? data.name.charAt(0).toUpperCase() : ""}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
