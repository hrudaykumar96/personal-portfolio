"use client";

import { useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { EMPTY_PORTFOLIO_DATA } from "@/lib/default-data";
import {
  generateResumePdf,
  splitExperienceBullets,
} from "@/lib/generate-resume-pdf";
import type { PortfolioData } from "@/lib/types";
import { SocialLinks } from "./SocialLinks";

type TabKey = "qualification" | "experience" | "skills" | "certification";

function sortNewestFirst<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const numA = Number(a.id.match(/(\d+)$/)?.[1] ?? 0);
    const numB = Number(b.id.match(/(\d+)$/)?.[1] ?? 0);
    return numB - numA;
  });
}

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  {
    key: "qualification",
    label: "Qualification",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    key: "experience",
    label: "Experience",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    key: "skills",
    label: "Skills",
    icon: <Code2 className="h-4 w-4" />,
  },
  {
    key: "certification",
    label: "Certification",
    icon: <Award className="h-4 w-4" />,
  },
];

export function AboutView() {
  const [data, setData] = useState<PortfolioData>(EMPTY_PORTFOLIO_DATA);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("qualification");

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
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-14">
        {/* Top Profile Card Skeleton */}
        <div className="animate-pulse rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-none">
          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="flex justify-center lg:col-span-4">
              <div className="h-44 w-44 rounded-3xl bg-slate-200 sm:h-56 sm:w-56 lg:h-64 lg:w-64 dark:bg-slate-800" />
            </div>
            <div className="space-y-5 lg:col-span-8">
              <div className="flex flex-col items-center justify-between gap-4 lg:flex-row">
                <div className="space-y-2">
                  <div className="mx-auto h-4 w-24 rounded-full bg-slate-200 lg:mx-0 dark:bg-slate-800" />
                  <div className="mx-auto h-9 w-56 rounded-xl bg-slate-200 lg:mx-0 dark:bg-slate-800" />
                </div>
                <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-44 dark:bg-slate-800" />
              </div>
              <div className="space-y-2.5">
                <div className="h-4 w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-11/12 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="flex justify-center gap-3 lg:justify-start">
                <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Skeleton */}
        <div className="mt-8 animate-pulse">
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-white/75 p-2 backdrop-blur-xl sm:flex sm:flex-wrap dark:border-slate-800/80 dark:bg-slate-900/75">
            <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
            <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
            <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-24 dark:bg-slate-800" />
            <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
          </div>

          {/* Tab Content Skeleton */}
          <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/75">
            <div className="h-7 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-14">
      {/* Fixed About Section */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-none">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-600 via-cyan-500 to-fuchsia-500"
        />
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Profile Image */}
          <div className="flex justify-center lg:col-span-4">
            <div className="relative">
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-indigo-500 via-cyan-400 to-fuchsia-500 opacity-50 blur-lg" />
              <div className="relative h-44 w-44 overflow-hidden rounded-3xl border-2 border-white/80 bg-slate-200 shadow-lg sm:h-56 sm:w-56 lg:h-64 lg:w-64 dark:border-slate-700 dark:bg-slate-800">
                {data.profileImageUrl ? (
                  <img
                    src={data.profileImageUrl}
                    alt={data.name || "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-5xl font-bold text-slate-500">
                    {data.name ? data.name.charAt(0).toUpperCase() : ""}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Fixed About Info */}
          <div className="min-w-0 space-y-5 text-center lg:col-span-8 lg:text-left">
            <div className="flex flex-col items-center justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-cyan-400">
                  <User className="h-3.5 w-3.5" />
                  <span>About Me</span>
                </div>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                  {data.name}
                </h1>
              </div>

              {data.name && (
                <button
                  type="button"
                  onClick={() => generateResumePdf(data)}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:scale-[1.02] sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Resume</span>
                </button>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {data.aboutMe}
            </p>

            <div className="grid gap-3 pt-1 text-left sm:grid-cols-2">
              {data.email && (
                <a
                  href={`mailto:${data.email}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-sm transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <Mail className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {data.email}
                  </span>
                </a>
              )}
              {data.mobile && (
                <a
                  href={`tel:${data.mobile}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-sm transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <Phone className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {data.mobile}
                  </span>
                </a>
              )}
              {data.location && (
                <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-sm dark:border-slate-800 dark:bg-slate-950/60">
                  <MapPin className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {data.location}
                  </span>
                </div>
              )}
              {data.gender && (
                <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-sm dark:border-slate-800 dark:bg-slate-950/60">
                  <User className="h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-400" />
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {data.gender}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-center lg:justify-start">
              <SocialLinks links={data.socialLinks} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Sections (About stays fixed above) */}
      <div className="mt-8">
        <div
          role="tablist"
          aria-label="Portfolio details"
          className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-white/75 p-2 backdrop-blur-xl sm:flex sm:flex-wrap sm:justify-center lg:justify-start dark:border-slate-800/80 dark:bg-slate-900/75"
        >
          {TABS.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all sm:px-4 sm:text-sm ${
                  selected
                    ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-lg backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/75">
          {activeTab === "qualification" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Qualifications
              </h2>
              {data.qualifications.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No qualifications added yet.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {sortNewestFirst(data.qualifications).map((item) => (
                    <div
                      key={item.id}
                      className="min-w-0 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <h3 className="min-w-0 break-words font-bold text-slate-900 dark:text-white">
                          {item.degree}
                        </h3>
                        <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                          {item.period}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-cyan-400">
                        {item.institution}
                      </p>
                      {item.grade && (
                        <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Grade: {item.grade}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "experience" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Experience
              </h2>
              {data.experiences.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No experience added yet.
                </p>
              ) : (
                <div className="relative space-y-5 border-l-2 border-indigo-200 pl-5 dark:border-cyan-500/30">
                  {sortNewestFirst(data.experiences).map((item) => (
                    <div
                      key={item.id}
                      className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-6 -left-[1.7rem] h-3 w-3 rounded-full border-2 border-white bg-indigo-600 dark:border-slate-900 dark:bg-cyan-400"
                      />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                            {item.role}
                          </h3>
                          <p className="text-sm font-medium text-indigo-600 dark:text-cyan-400">
                            {item.company}
                            {item.location ? ` • ${item.location}` : ""}
                          </p>
                        </div>
                        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                          {item.period}
                        </span>
                      </div>
                      {(() => {
                        const bullets = splitExperienceBullets(item.description);
                        if (bullets.length === 0) return null;
                        return (
                          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 marker:text-indigo-500 dark:text-slate-300 dark:marker:text-cyan-400">
                            {bullets.map((point, bIdx) => (
                              <li key={bIdx}>{point}</li>
                            ))}
                          </ul>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "skills" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Skills
              </h2>
              {data.skills.length === 0 ? (
                <p className="text-sm text-slate-500">No skills added yet.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {data.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60 dark:text-white dark:hover:border-cyan-400"
                    >
                      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500" />
                      <span>{skill.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "certification" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Certifications
              </h2>
              {data.certifications.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No certifications added yet.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {sortNewestFirst(data.certifications).map((cert) => (
                    <div
                      key={cert.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div>
                        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <h3 className="min-w-0 break-words font-bold text-slate-900 dark:text-white">
                            {cert.title}
                          </h3>
                          <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                            {cert.date}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-cyan-400">
                          {cert.issuer}
                        </p>
                      </div>

                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-cyan-400"
                        >
                          <span>View Credential</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
