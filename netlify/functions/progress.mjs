import { getStore } from "@netlify/blobs";

// Player-code progress backup for Pic Puzzle. One small JSON record per player code in Netlify Blobs.
// The code is never stored: records are keyed by a salted SHA-256 hash of it.
const CODE = /^[A-Z]{3,8}-[A-Z]{3,8}-[A-Z]{3,8}-[0-9]{4}$/;
const ID = /^[a-z0-9]{6,40}$/;
const KEY = /^[a-f0-9]{16,64}$/;
const NAME = /^[\p{L}\p{N} ._-]{2,16}$/u;
const COLOR = /^#[0-9a-f]{6}$/i;
const MAX_BODY = 8000;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Returns a cleaned copy of the progress, or null when anything is out of range.
function clean(d) {
  if (!d || typeof d !== "object") return null;
  const name = typeof d.name === "string" ? d.name.trim().replace(/\s+/g, " ") : "";
  if (!NAME.test(name) || !COLOR.test(d.color || "")) return null;
  const stars = {}, best = {};
  for (const [k, v] of Object.entries(d.stars || {})) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 0 || n > 99 || !Number.isInteger(v) || v < 0 || v > 3) return null;
    if (v > 0) stars[n] = v;
  }
  for (const [k, v] of Object.entries(d.best || {})) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 0 || n > 99 || !v || typeof v !== "object") return null;
    const t = Number(v.t), m = Number(v.m);
    if (!Number.isFinite(t) || t < 0 || t > 86400 || !Number.isInteger(m) || m < 0 || m > 10000) return null;
    best[n] = { t, m };
  }
  const out = { name, color: d.color, stars, best, lb: d.lb !== false };
  if (d.lbId !== undefined) { if (!ID.test(d.lbId || "")) return null; out.lbId = d.lbId; }
  if (d.lbKey !== undefined) { if (!KEY.test(d.lbKey || "")) return null; out.lbKey = d.lbKey; }
  return out;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: "too large" }, 413);
    let b;
    try { b = JSON.parse(text); } catch { return json({ error: "bad json" }, 400); }
    const code = typeof b.code === "string" ? b.code : "";
    if (!CODE.test(code)) return json({ error: "invalid code" }, 400);

    const store = getStore({ name: "progress", consistency: "strong" });
    const key = await sha256("pic-puzzle-progress:" + code);
    const old = await store.get(key, { type: "json" });

    if (b.op === "load") {
      return old ? json({ data: old.data }) : json({ error: "not found" }, 404);
    }

    if (b.op === "delete") {
      if (old) await store.delete(key);
      return json({ ok: true });
    }

    if (b.op === "save") {
      const d = clean(b.data);
      if (!d) return json({ error: "invalid progress" }, 400);
      if (old && old.data) {
        // Never lose progress: keep the better result per level.
        for (const [k, v] of Object.entries(old.data.stars || {})) if (v > (d.stars[k] || 0)) d.stars[k] = v;
        for (const [k, v] of Object.entries(old.data.best || {})) if (!d.best[k] || v.t < d.best[k].t) d.best[k] = v;
        if (old.data.lbId && !d.lbId) d.lbId = old.data.lbId;
        if (old.data.lbKey && !d.lbKey) d.lbKey = old.data.lbKey;
      }
      await store.setJSON(key, { data: d, updated: Date.now() });
      return json({ data: d });
    }

    return json({ error: "unknown operation" }, 400);
  } catch (e) {
    return json({ error: "server error" }, 500);
  }
};

export const config = { path: "/api/progress" };
