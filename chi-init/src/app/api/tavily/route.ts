import { tavilyEntity, tavilyResearch } from "@/lib/tavily";
import type { CategoryId } from "@/lib/types";

const CATS: CategoryId[] = ["food", "cafe", "third", "books", "games"];

/**
 * POST /api/tavily
 *   { mode: "entity", name, neighborhood }
 *   { mode: "research", neighborhood, category }
 * Runs on the server so the Tavily key stays private.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const neighborhood = typeof body.neighborhood === "string" ? body.neighborhood.slice(0, 80) : "";

  if (body.mode === "entity") {
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
    if (!name) return Response.json({ error: "Add a business name." }, { status: 400 });
    return Response.json(await tavilyEntity(name, neighborhood));
  }

  if (body.mode === "research") {
    const category = CATS.includes(body.category as CategoryId) ? (body.category as CategoryId) : "food";
    return Response.json(await tavilyResearch(neighborhood, category));
  }

  return Response.json({ error: 'Use mode "entity" or "research".' }, { status: 400 });
}
