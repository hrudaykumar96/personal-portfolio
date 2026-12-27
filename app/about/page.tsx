import type { Metadata } from "next";
import { AboutView } from "@/components/AboutView";

export const metadata: Metadata = {
  title: "About",
  description:
    "About me, resume download, qualifications, work experience, skills, and certifications.",
  openGraph: {
    type: "profile",
    title: "About | Personal Portfolio",
    description:
      "About me, resume download, qualifications, work experience, skills, and certifications.",
  },
  twitter: {
    card: "summary_large_image",
    title: "About | Personal Portfolio",
    description:
      "About me, resume download, qualifications, work experience, skills, and certifications.",
  },
};

export default function AboutPage() {
  return <AboutView />;
}
