import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { ParticleBackground } from "@/components/ParticleBackground";
import { PortfolioChatbot } from "@/components/PortfolioChatbot";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Personal Portfolio",
    template: "%s | Personal Portfolio",
  },
  description:
    "Full Stack Developer personal portfolio showcasing experience, qualifications, skills, certifications, and resume.",
  keywords: [
    "Portfolio",
    "Full Stack Developer",
    "Frontend Developer",
    "Backend Developer",
    "Next.js",
    "TypeScript",
  ],
  openGraph: {
    type: "website",
    title: "Personal Portfolio",
    description:
      "Full Stack Developer personal portfolio showcasing experience, qualifications, skills, certifications, and resume.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Personal Portfolio",
    description:
      "Full Stack Developer personal portfolio showcasing experience, qualifications, skills, certifications, and resume.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
        <ThemeProvider>
          <ParticleBackground />
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/70 bg-white/60 py-4 text-center text-xs text-slate-500 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/60 dark:text-slate-400">
            © {new Date().getFullYear()} Personal Portfolio. All rights reserved.
          </footer>
          <PortfolioChatbot />
        </ThemeProvider>
      </body>
    </html>
  );
}
