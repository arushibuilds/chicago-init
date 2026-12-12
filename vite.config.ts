import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { Readable } from "node:stream";
import { defineConfig, loadEnv, type Plugin } from "vite";

// Serves the Netlify Function at /api/entity during `npm run dev`,
// so the Tavily profile lookup works on localhost. Put TAVILY_API_KEY in .env.local.
function localEntityApi(): Plugin {
  return {
    name: "local-entity-api",
    configureServer(server) {
      server.middlewares.use("/api/entity", async (req, res) => {
        try {
          const mod = await server.ssrLoadModule("/netlify/functions/entity.mts");
          const url = `http://${req.headers.host}${req.originalUrl ?? req.url}`;
          const hasBody = req.method !== "GET" && req.method !== "HEAD";
          const request = new Request(url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
            duplex: "half",
          } as RequestInit);
          const response: Response = await mod.default(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: String(err) }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.TAVILY_API_KEY) process.env.TAVILY_API_KEY ??= env.TAVILY_API_KEY;
  return { plugins: [react(), tailwindcss(), localEntityApi()] };
});
