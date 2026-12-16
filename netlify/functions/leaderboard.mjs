import { getStore } from "@netlify/blobs";

// Public leaderboard for Pic Puzzle. Stores one small JSON record per player in Netlify Blobs.
const ID = /^[a-z0-9]{6,40}$/;
const KEY = /^[a-f0-9]{16,64}$/;
const NAME = /^[\p{L}\p{N} ._-]{2,16}$/u;
const COLOR = /^#[0-9a-f]{6}$/i;
const MAX_PLAYERS = 2000;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default async (req) => {
  const store = getStore({ name: "leaderboard", consistency: "strong" });
  const url = new URL(req.url);

  try {
    if (req.method === "GET") {
      const { blobs } = await store.list();
      const rows = (
        await Promise.all(blobs.slice(0, MAX_PLAYERS).map((b) => store.get(b.key, { type: "json" })))
      ).filter((r) => r && r.stars > 0);
      rows.sort((a, b) => b.stars - a.stars || b.levels - a.levels || a.updated - b.updated);
      return json({
        players: rows.slice(0, 50).map(({ id, name, color, stars, levels }) => ({ id, name, color, stars, levels })),
      });
    }

    if (req.method === "POST") {
      const text = await req.text();
      if (text.length > 1000) return json({ error: "too large" }, 413);
      let b;
      try { b = JSON.parse(text); } catch { return json({ error: "bad json" }, 400); }
      const name = typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
      const stars = Number(b.stars), levels = Number(b.levels);
      if (!ID.test(b.id || "") || !KEY.test(b.key || "") || !NAME.test(name) || !COLOR.test(b.color || "")) {
        return json({ error: "invalid player" }, 400);
      }
      if (!Number.isInteger(stars) || !Number.isInteger(levels) || levels < 0 || levels > 100 ||
          stars < levels || stars > levels * 3) {
        return json({ error: "invalid score" }, 400);
      }
      const keyHash = await sha256(b.key);
      const old = await store.get(b.id, { type: "json" });
      if (old) {
        if (old.keyHash !== keyHash) return json({ error: "not your entry" }, 403);
      } else {
        const { blobs } = await store.list();
        if (blobs.length >= MAX_PLAYERS) return json({ error: "leaderboard full" }, 429);
      }
      await store.setJSON(b.id, {
        id: b.id, keyHash, name, color: b.color,
        stars: Math.max(stars, old ? old.stars : 0),
        levels: Math.max(levels, old ? old.levels : 0),
        updated: Date.now(),
      });
      return json({ ok: true });
    }

    if (req.method === "DELETE") {
      const id = url.searchParams.get("id") || "", key = url.searchParams.get("key") || "";
      if (!ID.test(id) || !KEY.test(key)) return json({ error: "invalid" }, 400);
      const old = await store.get(id, { type: "json" });
      if (old && old.keyHash === (await sha256(key))) await store.delete(id);
      return json({ ok: true });
    }

    return json({ error: "method not allowed" }, 405);
  } catch (e) {
    return json({ error: "server error" }, 500);
  }
};

export const config = { path: "/api/leaderboard" };
