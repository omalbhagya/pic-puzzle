// Downloads one freely licensed photo per landmark from Wikimedia Commons into public/images/.
// Run on your own computer (needs internet and Node 18+):  node scripts/fetch-photos.mjs
// Then open public/index.html through the site and check every picture. Replace any you dislike
// with your own 01.jpg ... 25.jpg (same names). Missing files fall back to the drawn illustration.
import { mkdir, writeFile } from "node:fs/promises";

const PLACES = [
  "Great Pyramid of Giza", "Great Wall of China Mutianyu", "Petra Treasury Al-Khazneh", "Christ the Redeemer Rio de Janeiro",
  "Machu Picchu", "Chichen Itza El Castillo", "Colosseum Rome", "Taj Mahal",
  "Sigiriya rock fortress", "Temple of the Tooth Kandy", "Galle Fort lighthouse", "Nine Arch Bridge Ella",
  "Lotus Tower Colombo", "Adam's Peak Sri Pada", "Ruwanwelisaya stupa Anuradhapura", "stilt fishermen Koggala Sri Lanka",
  "Nuwara Eliya tea plantation", "Eiffel Tower", "Statue of Liberty", "Sydney Opera House",
  "Elizabeth Tower Big Ben", "Burj Khalifa", "Mount Fuji", "Leaning Tower of Pisa", "Golden Gate Bridge",
];
const UA = { "User-Agent": "PicPuzzleBuilder/1.0 (personal project; set your contact here)" };
const OK_LICENSE = /^(CC0|CC BY(-SA)? [\d.]+|Public domain|PD)/i;
const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

async function find(query) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  Object.entries({
    action: "query", format: "json", generator: "search", gsrnamespace: 6, gsrlimit: 30,
    gsrsearch: `${query} filetype:bitmap`, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: 900,
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u, { headers: UA });
  if (!res.ok) throw new Error("API " + res.status);
  const pages = Object.values((await res.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
  for (const p of pages) {
    const i = p.imageinfo?.[0];
    if (!i || i.mime !== "image/jpeg" || i.width < 1200 || i.height < 700 || i.width < i.height) continue;
    const m = i.extmetadata || {};
    const license = strip(m.LicenseShortName?.value);
    if (!OK_LICENSE.test(license) || /NC|ND/.test(license)) continue;
    return { url: i.thumburl, title: p.title.replace(/^File:/, ""), author: strip(m.Artist?.value) || "Unknown", license, page: i.descriptionurl };
  }
  return null;
}

await mkdir("public/images", { recursive: true });
const credits = [];
for (let k = 0; k < PLACES.length; k++) {
  const name = String(k + 1).padStart(2, "0") + ".jpg";
  try {
    const hit = await find(PLACES[k]);
    if (!hit) { console.log(name, PLACES[k], "-> no suitable photo, keeping illustration"); continue; }
    const img = await fetch(hit.url, { headers: UA });
    if (!img.ok) throw new Error("download " + img.status);
    await writeFile("public/images/" + name, Buffer.from(await img.arrayBuffer()));
    credits.push({ file: name, place: PLACES[k], title: hit.title, author: hit.author, license: hit.license, page: hit.page });
    console.log(name, PLACES[k], "->", hit.title, "|", hit.license);
  } catch (e) { console.log(name, PLACES[k], "-> failed:", e.message); }
  await new Promise((r) => setTimeout(r, 400));
}
await writeFile("public/images/credits.json", JSON.stringify(credits, null, 2));
console.log(`Done: ${credits.length} of ${PLACES.length} photos. Credits saved to public/images/credits.json`);
