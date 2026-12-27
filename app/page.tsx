import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";

export const metadata: Metadata = {
  title: "Home",
  description:
    "Personal portfolio home page featuring developer profile, roles, resume download, and social links.",
  openGraph: {
    type: "website",
    title: "Home | Personal Portfolio",
    description:
      "Personal portfolio home page featuring developer profile, roles, resume download, and social links.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Home | Personal Portfolio",
    description:
      "Personal portfolio home page featuring developer profile, roles, resume download, and social links.",
  },
};

export default function HomePage() {
  return <HomeView />;
}
