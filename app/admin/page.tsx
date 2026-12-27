import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description:
    "Manage portfolio profile, social links, qualifications, experience, skills, and certifications.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-6xl items-center justify-center px-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading admin dashboard...
          </p>
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}
