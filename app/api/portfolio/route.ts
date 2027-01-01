import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { isMongoConfigured } from "@/lib/mongodb";
import { getPortfolioData, savePortfolioData } from "@/lib/portfolio-db";
import type { PortfolioData } from "@/lib/types";

export async function GET() {
  const result = await getPortfolioData();
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function PUT(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured. Set MONGODB_URI in .env." },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as Partial<PortfolioData>;
    if (!body || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json(
        { error: "Name is required." },
        { status: 400 }
      );
    }

    const sanitized: PortfolioData = {
      name: body.name.trim(),
      taglinePrefix: (body.taglinePrefix ?? "I'm a").trim(),
      roles: Array.isArray(body.roles)
        ? body.roles.map((r) => String(r).trim()).filter(Boolean)
        : [],
      headline: (body.headline ?? "").trim(),
      aboutMe: (body.aboutMe ?? "").trim(),
      email: (body.email ?? "").trim(),
      mobile: (body.mobile ?? "").trim(),
      location: (body.location ?? "").trim(),
      gender: (body.gender ?? "").trim(),
      profileImageUrl: (body.profileImageUrl ?? "").trim(),
      resumeUrl: (body.resumeUrl ?? "").trim(),
      socialLinks: {
        facebook: (body.socialLinks?.facebook ?? "").trim(),
        instagram: (body.socialLinks?.instagram ?? "").trim(),
        telegram: (body.socialLinks?.telegram ?? "").trim(),
        whatsapp: (body.socialLinks?.whatsapp ?? "").trim(),
        linkedin: (body.socialLinks?.linkedin ?? "").trim(),
        github: (body.socialLinks?.github ?? "").trim(),
      },
      qualifications: Array.isArray(body.qualifications)
        ? body.qualifications
        : [],
      experiences: Array.isArray(body.experiences) ? body.experiences : [],
      skills: Array.isArray(body.skills) ? body.skills : [],
      certifications: Array.isArray(body.certifications)
        ? body.certifications
        : [],
    };

    const saved = await savePortfolioData(sanitized);
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    console.error("Save portfolio error:", err);
    return NextResponse.json(
      { error: "Failed to save portfolio data to MongoDB." },
      { status: 500 }
    );
  }
}
