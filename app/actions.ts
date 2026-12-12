"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser, SESSION_COOKIE, sessionValue } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { chicagoToUtc } from "@/lib/time";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);

export async function login(formData: FormData) {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = (await readDb()).users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) redirect("/login?error=1");
  (await cookies()).set(SESSION_COOKIE, sessionValue(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  redirect(user.role === "owner" ? "/portal" : user.role === "host" ? "/host" : "/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

/** Owner-only: business must be claimed by the signed-in owner. */
async function requireOwnerOf(businessId: string) {
  const user = await currentUser();
  if (!user || user.role !== "owner" || !user.businessIds.includes(businessId)) throw new Error("Not allowed");
  return user;
}

export async function updateSeats(formData: FormData) {
  const businessId = text(formData, "businessId");
  await requireOwnerOf(businessId);
  const op = text(formData, "op");
  await updateDb((db) => {
    const b = db.businesses.find((x) => x.id === businessId);
    if (!b) throw new Error("Unknown business");
    if (op === "max") {
      const max = Math.max(1, Math.min(5000, Math.floor(Number(formData.get("max")) || b.maxOccupancy)));
      b.maxOccupancy = max;
      b.openSeats = Math.min(b.openSeats, max);
    } else if (op === "full") {
      b.openSeats = 0;
    } else if (op === "empty") {
      b.openSeats = b.maxOccupancy;
    } else {
      const delta = Math.trunc(Number(op)) || 0;
      b.openSeats = Math.max(0, Math.min(b.maxOccupancy, b.openSeats + delta));
    }
    b.seatsUpdatedAt = new Date().toISOString();
  });
  revalidatePath("/", "layout");
}

export async function postDeal(formData: FormData) {
  const businessId = text(formData, "businessId");
  await requireOwnerOf(businessId);
  const title = text(formData, "title", 80);
  const details = text(formData, "details", 280);
  const daysLive = Math.max(1, Math.min(60, Number(formData.get("days")) || 7));
  if (!title) return;
  await updateDb((db) => {
    db.deals.unshift({
      id: `d-${randomUUID()}`,
      businessId,
      title,
      details,
      endsAt: new Date(Date.now() + daysLive * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
    });
  });
  revalidatePath("/", "layout");
}

export async function endDeal(formData: FormData) {
  const dealId = text(formData, "dealId");
  const deal = (await readDb()).deals.find((d) => d.id === dealId);
  if (!deal) return;
  await requireOwnerOf(deal.businessId);
  await updateDb((db) => {
    db.deals = db.deals.filter((d) => d.id !== dealId);
  });
  revalidatePath("/", "layout");
}

export async function addHappyHour(formData: FormData) {
  const businessId = text(formData, "businessId");
  await requireOwnerOf(businessId);
  const days = formData.getAll("days").map(Number).filter((d) => d >= 0 && d <= 6);
  const start = text(formData, "start", 5);
  const end = text(formData, "end", 5);
  const deal = text(formData, "deal", 120);
  if (!days.length || !/^\d\d:\d\d$/.test(start) || !/^\d\d:\d\d$/.test(end) || start >= end || !deal) return;
  await updateDb((db) => {
    db.businesses.find((b) => b.id === businessId)?.happyHours.push({ days, start, end, deal });
  });
  revalidatePath("/", "layout");
}

export async function claimBusiness(formData: FormData) {
  const businessId = text(formData, "businessId");
  const user = await currentUser();
  if (!user || user.role !== "owner") throw new Error("Only business owner accounts can claim");
  await updateDb((db) => {
    const b = db.businesses.find((x) => x.id === businessId);
    if (!b || b.claimedBy) throw new Error("Already claimed");
    // MVP: verification (email/phone + admin approval) is not built yet.
    b.claimedBy = user.id;
    db.users.find((u) => u.id === user.id)?.businessIds.push(businessId);
  });
  revalidatePath("/", "layout");
  redirect("/portal");
}

export async function createEvent(formData: FormData) {
  const user = await currentUser();
  if (!user || (user.role !== "host" && user.role !== "owner")) throw new Error("Not allowed");
  const businessId = text(formData, "businessId");
  const title = text(formData, "title", 100);
  const date = text(formData, "date", 10);
  const time = text(formData, "time", 5);
  const hours = Math.max(1, Math.min(12, Number(formData.get("hours")) || 2));
  const venue = (await readDb()).businesses.find((b) => b.id === businessId);
  if (!venue || !title || !/^\d{4}-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(time)) redirect("/host?error=1");
  if (user.role === "owner" && !user.businessIds.includes(businessId)) throw new Error("Not allowed");
  const start = chicagoToUtc(date, time);
  await updateDb((db) => {
    db.events.push({
      id: `e-${randomUUID()}`,
      title,
      businessId,
      hostId: user.id,
      hostName: user.name,
      category: text(formData, "category", 30) || "Community",
      description: text(formData, "description", 500),
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + hours * 3600000).toISOString(),
    });
  });
  revalidatePath("/", "layout");
  redirect("/host?created=1");
}
