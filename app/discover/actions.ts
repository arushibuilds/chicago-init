"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { refreshWebFeed, refreshWebProfile } from "@/lib/web";

const text = (f: FormData, key: string, max = 120) => String(f.get(key) ?? "").trim().slice(0, max);

export async function refreshFeedAction(formData: FormData) {
  await requireUser();
  const hoodId = text(formData, "n");
  const hood = (await readDb()).neighborhoods.find((x) => x.id === hoodId);
  if (!hood) redirect("/discover");
  const res = await refreshWebFeed(hood.id, hood.name);
  const q = new URLSearchParams({ n: hood.id });
  if (res.error) q.set("err", res.error);
  redirect(`/discover?${q}`);
}

export async function buildProfileAction(formData: FormData) {
  await requireUser();
  const name = text(formData, "name");
  const hoodId = text(formData, "n");
  if (!name) redirect(`/discover?n=${encodeURIComponent(hoodId)}`);
  const hood = (await readDb()).neighborhoods.find((x) => x.id === hoodId);
  const res = await refreshWebProfile(name, hood?.name ?? null);
  const q = new URLSearchParams({ p: name });
  if (hood) q.set("n", hood.id);
  if (res.error) q.set("err", res.error);
  redirect(`/discover?${q}#profile`);
}
