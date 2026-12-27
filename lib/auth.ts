import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb, isMongoConfigured } from "./mongodb";

export const ADMIN_COOKIE_NAME = "admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "portfolio-dev-jwt-secret-please-set-JWT_SECRET-in-env-local";
  return new TextEncoder().encode(secret);
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<{ ok: boolean; email?: string; error?: string }> {
  if (!isMongoConfigured()) {
    return {
      ok: false,
      error: "MongoDB is not configured. Set MONGODB_URI in .env.",
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  const db = await getDb();
  const admin = await db.collection("admins").findOne<{
    email: string;
    password?: string;
    passwordHash?: string;
  }>({ email: normalizedEmail });

  if (!admin) {
    return { ok: false, error: "Invalid email or password." };
  }

  const stored = admin.passwordHash ?? admin.password ?? "";
  if (!stored) {
    return { ok: false, error: "Invalid email or password." };
  }

  const isBcrypt =
    stored.startsWith("$2a$") ||
    stored.startsWith("$2b$") ||
    stored.startsWith("$2y$");

  const valid = isBcrypt
    ? await bcrypt.compare(password, stored)
    : timingSafeMatch(password, stored);

  if (!valid) {
    return { ok: false, error: "Invalid email or password." };
  }

  return { ok: true, email: admin.email };
}

export async function signAdminToken(email: string): Promise<string> {
  return new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string
): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.role !== "admin" || typeof payload.email !== "string") {
      return null;
    }
    return { email: payload.email };
  } catch {
    return null;
  }
}

export async function getAuthenticatedAdmin(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}
