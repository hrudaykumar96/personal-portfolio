import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  signAdminToken,
  verifyAdminCredentials,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email ?? "";
    const password = body.password ?? "";

    const result = await verifyAdminCredentials(email, password);
    if (!result.ok || !result.email) {
      return NextResponse.json(
        { error: result.error ?? "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signAdminToken(result.email);
    const response = NextResponse.json({
      ok: true,
      email: result.email,
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to process login request." },
      { status: 500 }
    );
  }
}
