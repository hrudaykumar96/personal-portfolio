import type { Metadata } from "next";
import { ContactView } from "@/components/ContactView";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch via the contact form, email, phone, or social links.",
  openGraph: {
    type: "website",
    title: "Contact | Personal Portfolio",
    description:
      "Get in touch via the contact form, email, phone, or social links.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact | Personal Portfolio",
    description:
      "Get in touch via the contact form, email, phone, or social links.",
  },
};

export default function ContactPage() {
  return <ContactView />;
}
