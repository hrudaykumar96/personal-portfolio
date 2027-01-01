"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  GraduationCap,
  Plus,
  Save,
  Share2,
  Trash2,
  User,
} from "lucide-react";
import { EMPTY_PORTFOLIO_DATA } from "@/lib/default-data";
import type { PortfolioData } from "@/lib/types";

type AdminSection =
  | "profile"
  | "social"
  | "qualifications"
  | "experiences"
  | "skills"
  | "certifications";

const SECTIONS: { key: AdminSection; label: string; icon: React.ReactNode }[] = [
  { key: "profile", label: "Profile & Contact", icon: <User className="h-4 w-4" /> },
  { key: "social", label: "Social Links", icon: <Share2 className="h-4 w-4" /> },
  {
    key: "qualifications",
    label: "Qualifications",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    key: "experiences",
    label: "Experience",
    icon: <Briefcase className="h-4 w-4" />,
  },
  { key: "skills", label: "Skills", icon: <Code2 className="h-4 w-4" /> },
  {
    key: "certifications",
    label: "Certifications",
    icon: <Award className="h-4 w-4" />,
  },
];

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-cyan-400";

const labelClass =
  "mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300";

export function AdminDashboardSkeleton() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header Skeleton */}
      <div className="mb-6 flex animate-pulse flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-lg backdrop-blur-xl sm:flex-row sm:items-center sm:p-6 dark:border-slate-800/80 dark:bg-slate-900/80">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-72 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-10 w-full rounded-xl bg-slate-200 sm:w-36 dark:bg-slate-800" />
      </div>

      {/* Section Tabs Skeleton */}
      <div className="mb-6 grid animate-pulse grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-white/80 p-2 backdrop-blur-xl sm:flex sm:flex-wrap dark:border-slate-800/80 dark:bg-slate-900/80">
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-36 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-28 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-24 dark:bg-slate-800" />
        <div className="h-9 w-full rounded-xl bg-slate-200 sm:w-32 dark:bg-slate-800" />
      </div>

      {/* Editor Card Skeleton */}
      <div className="animate-pulse space-y-6 rounded-3xl border border-slate-200/80 bg-white/85 p-4 shadow-xl backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/80">
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </section>
  );
}

export function AdminDashboard() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");
  const [data, setData] = useState<PortfolioData>(EMPTY_PORTFOLIO_DATA);
  const [activeSection, setActiveSection] = useState<AdminSection>("profile");
  const [newRole, setNewRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const authRes = await fetch("/api/auth/me", { cache: "no-store" });
        const authJson = (await authRes.json()) as {
          authenticated?: boolean;
          email?: string;
        };
        if (!authJson.authenticated) {
          router.replace("/login");
          return;
        }
        if (active) {
          setAuthorized(true);
          setAdminEmail(authJson.email ?? "");
        }

        const portRes = await fetch("/api/portfolio", { cache: "no-store" });
        const portJson = (await portRes.json()) as { data?: PortfolioData };
        if (active && portJson.data) {
          setData(portJson.data);
        }
      } catch {
        router.replace("/login");
      } finally {
        if (active) setLoadingData(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [router]);

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: PortfolioData;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setStatus({
          type: "error",
          message: json.error ?? "Failed to save portfolio.",
        });
      } else {
        if (json.data) setData(json.data);
        setStatus({
          type: "success",
          message: "Portfolio saved successfully!",
        });
      }
    } catch {
      setStatus({
        type: "error",
        message: "Network error while saving portfolio.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (authorized === null || loadingData) {
    return <AdminDashboardSkeleton />;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="relative mb-6 flex flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-lg backdrop-blur-xl sm:flex-row sm:items-center sm:p-6 dark:border-slate-800/80 dark:bg-slate-900/80">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-600 via-cyan-500 to-fuchsia-500"
        />
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            Signed in as <span className="font-semibold">{adminEmail}</span>.
            Edit and save your portfolio updates.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-60 sm:w-auto"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {status && (
        <div
          className={`mb-6 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            status.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
          }`}
        >
          {status.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{status.message}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-white/80 p-2 backdrop-blur-xl sm:flex sm:flex-wrap dark:border-slate-800/80 dark:bg-slate-900/80">
        {SECTIONS.map((sec) => {
          const active = activeSection === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              onClick={() => setActiveSection(sec.key)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                active
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {sec.icon}
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white/85 p-4 shadow-xl backdrop-blur-xl sm:p-8 dark:border-slate-800/80 dark:bg-slate-900/80">
        {activeSection === "profile" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  className={inputClass}
                  value={data.name}
                  onChange={(e) => setData({ ...data, name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Typing Prefix</label>
                <input
                  className={inputClass}
                  value={data.taglinePrefix}
                  onChange={(e) =>
                    setData({ ...data, taglinePrefix: e.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  className={inputClass}
                  value={data.email}
                  onChange={(e) => setData({ ...data, email: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Mobile Number</label>
                <input
                  className={inputClass}
                  value={data.mobile}
                  onChange={(e) => setData({ ...data, mobile: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input
                  className={inputClass}
                  value={data.location}
                  onChange={(e) =>
                    setData({ ...data, location: e.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Gender</label>
                <select
                  className={inputClass}
                  value={data.gender ?? ""}
                  onChange={(e) =>
                    setData({ ...data, gender: e.target.value })
                  }
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Resume URL</label>
                <input
                  className={inputClass}
                  value={data.resumeUrl}
                  onChange={(e) =>
                    setData({ ...data, resumeUrl: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid items-center gap-4 sm:grid-cols-12">
              <div className="sm:col-span-9">
                <label className={labelClass}>Profile Image URL</label>
                <input
                  className={inputClass}
                  value={data.profileImageUrl}
                  onChange={(e) =>
                    setData({ ...data, profileImageUrl: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-center sm:col-span-3">
                <div className="h-20 w-20 overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                  {data.profileImageUrl ? (
                    <img
                      src={data.profileImageUrl}
                      alt="Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
              </div>
            </div>

            <div>
              <label className={labelClass}>Home Headline</label>
              <input
                className={inputClass}
                value={data.headline}
                onChange={(e) => setData({ ...data, headline: e.target.value })}
              />
            </div>

            <div>
              <label className={labelClass}>About Me</label>
              <textarea
                rows={4}
                className={inputClass}
                value={data.aboutMe}
                onChange={(e) => setData({ ...data, aboutMe: e.target.value })}
              />
            </div>

            {/* Typing Roles */}
            <div>
              <label className={labelClass}>
                Animated Typing Roles (cycles continuously)
              </label>
              <div className="mb-3 flex flex-wrap gap-2">
                {data.roles.map((role, idx) => (
                  <span
                    key={`${role}-${idx}`}
                    className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300"
                  >
                    <span>{role}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          roles: data.roles.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-500 hover:text-rose-700"
                      aria-label={`Remove ${role}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className={inputClass}
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newRole.trim();
                    if (!trimmed) return;
                    setData({ ...data, roles: [...data.roles, trimmed] });
                    setNewRole("");
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === "social" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["github", "GitHub URL"],
                ["linkedin", "LinkedIn URL"],
                ["facebook", "Facebook URL"],
                ["instagram", "Instagram URL"],
                ["telegram", "Telegram URL"],
                ["whatsapp", "WhatsApp URL"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <input
                  className={inputClass}
                  value={data.socialLinks[key]}
                  onChange={(e) =>
                    setData({
                      ...data,
                      socialLinks: {
                        ...data.socialLinks,
                        [key]: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}

        {activeSection === "qualifications" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Qualifications
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    qualifications: [
                      {
                        id: `qual-${Date.now()}`,
                        degree: "",
                        institution: "",
                        period: "",
                        grade: "",
                        description: "",
                      },
                      ...data.qualifications,
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Add Qualification</span>
              </button>
            </div>

            {data.qualifications.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        qualifications: data.qualifications.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Degree</label>
                    <input
                      className={inputClass}
                      value={item.degree}
                      onChange={(e) => {
                        const next = [...data.qualifications];
                        next[idx] = { ...item, degree: e.target.value };
                        setData({ ...data, qualifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Institution</label>
                    <input
                      className={inputClass}
                      value={item.institution}
                      onChange={(e) => {
                        const next = [...data.qualifications];
                        next[idx] = { ...item, institution: e.target.value };
                        setData({ ...data, qualifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Period</label>
                    <input
                      className={inputClass}
                      value={item.period}
                      onChange={(e) => {
                        const next = [...data.qualifications];
                        next[idx] = { ...item, period: e.target.value };
                        setData({ ...data, qualifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Grade / CGPA</label>
                    <input
                      className={inputClass}
                      value={item.grade ?? ""}
                      onChange={(e) => {
                        const next = [...data.qualifications];
                        next[idx] = { ...item, grade: e.target.value };
                        setData({ ...data, qualifications: next });
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Description</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={item.description ?? ""}
                    onChange={(e) => {
                      const next = [...data.qualifications];
                      next[idx] = { ...item, description: e.target.value };
                      setData({ ...data, qualifications: next });
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeSection === "experiences" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Experiences
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    experiences: [
                      {
                        id: `exp-${Date.now()}`,
                        role: "",
                        company: "",
                        period: "",
                        location: "",
                        description: "",
                      },
                      ...data.experiences,
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Add Experience</span>
              </button>
            </div>

            {data.experiences.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        experiences: data.experiences.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Role / Title</label>
                    <input
                      className={inputClass}
                      value={item.role}
                      onChange={(e) => {
                        const next = [...data.experiences];
                        next[idx] = { ...item, role: e.target.value };
                        setData({ ...data, experiences: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Company</label>
                    <input
                      className={inputClass}
                      value={item.company}
                      onChange={(e) => {
                        const next = [...data.experiences];
                        next[idx] = { ...item, company: e.target.value };
                        setData({ ...data, experiences: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Period</label>
                    <input
                      className={inputClass}
                      value={item.period}
                      onChange={(e) => {
                        const next = [...data.experiences];
                        next[idx] = { ...item, period: e.target.value };
                        setData({ ...data, experiences: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      className={inputClass}
                      value={item.location ?? ""}
                      onChange={(e) => {
                        const next = [...data.experiences];
                        next[idx] = { ...item, location: e.target.value };
                        setData({ ...data, experiences: next });
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Description</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={item.description}
                    onChange={(e) => {
                      const next = [...data.experiences];
                      next[idx] = { ...item, description: e.target.value };
                      setData({ ...data, experiences: next });
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeSection === "skills" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Skills
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    skills: [
                      ...data.skills,
                      {
                        id: `sk-${Date.now()}`,
                        name: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Add Skill</span>
              </button>
            </div>

            {data.skills.map((item, idx) => (
              <div
                key={item.id}
                className="grid items-end gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-12 dark:border-slate-800"
              >
                <div className="sm:col-span-11">
                  <label className={labelClass}>Skill Name</label>
                  <input
                    className={inputClass}
                    value={item.name}
                    onChange={(e) => {
                      const next = [...data.skills];
                      next[idx] = { ...item, name: e.target.value };
                      setData({ ...data, skills: next });
                    }}
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        skills: data.skills.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Remove skill"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeSection === "certifications" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Certifications
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    certifications: [
                      {
                        id: `cert-${Date.now()}`,
                        title: "",
                        issuer: "",
                        date: "",
                        credentialUrl: "",
                      },
                      ...data.certifications,
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Add Certification</span>
              </button>
            </div>

            {data.certifications.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        certifications: data.certifications.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Title</label>
                    <input
                      className={inputClass}
                      value={item.title}
                      onChange={(e) => {
                        const next = [...data.certifications];
                        next[idx] = { ...item, title: e.target.value };
                        setData({ ...data, certifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Issuer</label>
                    <input
                      className={inputClass}
                      value={item.issuer}
                      onChange={(e) => {
                        const next = [...data.certifications];
                        next[idx] = { ...item, issuer: e.target.value };
                        setData({ ...data, certifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Date / Year</label>
                    <input
                      className={inputClass}
                      value={item.date}
                      onChange={(e) => {
                        const next = [...data.certifications];
                        next[idx] = { ...item, date: e.target.value };
                        setData({ ...data, certifications: next });
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Credential URL</label>
                    <input
                      className={inputClass}
                      value={item.credentialUrl ?? ""}
                      onChange={(e) => {
                        const next = [...data.certifications];
                        next[idx] = { ...item, credentialUrl: e.target.value };
                        setData({ ...data, certifications: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
