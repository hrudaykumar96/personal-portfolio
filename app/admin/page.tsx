import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AdminDashboard,
  AdminDashboardSkeleton,
} from "@/components/AdminDashboard";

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
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboard />
    </Suspense>
  );
}
