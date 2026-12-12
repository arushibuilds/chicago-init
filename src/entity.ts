/** Client for the Tavily entity function (netlify/functions/entity.mts). */
export type EntityProfile = {
  name: string;
  summary: string;
  address: string;
  website: string;
  sources: { title: string; url: string }[];
};

export async function buildProfileFromWeb(name: string, neighborhood: string): Promise<EntityProfile> {
  const res = await fetch(`/api/entity?${new URLSearchParams({ name, neighborhood })}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new Error("Web profiles work on the deployed site (Netlify Function), not in local preview.");
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as EntityProfile;
}
