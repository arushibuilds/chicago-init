import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readDb } from "./db";
import type { Role, User } from "./types";

export const SESSION_COOKIE = "chi_session";
function secret() {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  // Deployed sites must not sign sessions with a key that is public in this repo.
  if (process.env.CHI_STORE === "blobs") throw new Error("SESSION_SECRET is not set for this site");
  return "dev-only-secret-change-me";
}

function sign(userId: string) {
  return createHmac("sha256", secret()).update(userId).digest("hex");
}

export function sessionValue(userId: string) {
  return `${userId}.${sign(userId)}`;
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  const userId = raw.slice(0, dot);
  const given = Buffer.from(raw.slice(dot + 1), "hex");
  const expected = Buffer.from(sign(userId), "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return (await readDb()).users.find((u) => u.id === userId) ?? null;
}

export async function requireUser(roles?: Role[]): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
