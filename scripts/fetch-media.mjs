// 종별 대표 사진(Wikimedia Commons)과 라이선스·저작자 정보를 가져와 src/data/media.json에 저장한다.
// 실행: node scripts/fetch-media.mjs
import { readFile, writeFile } from "node:fs/promises";

const UA = "birds-edu-prototype/0.1 (educational, non-commercial)";
const API = "https://en.wikipedia.org/w/api.php";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function query(params, attempt = 0) {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  await sleep(1500);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (res.status === 429 && attempt < 4) {
    await sleep(5000 * (attempt + 1));
    return query(params, attempt + 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const stripHtml = (s = "") => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

const source = await readFile(new URL("../src/data/species.ts", import.meta.url), "utf8");
const entries = [...source.matchAll(/id: "([^"]+)",\s*\n\s*nameKo[\s\S]*?wikiTitle: "([^"]+)"/g)].map((m) => ({
  id: m[1],
  title: m[2],
}));

const media = {};
for (const { id, title } of entries) {
  const page = await query({ action: "query", titles: title, prop: "pageimages", piprop: "name", redirects: "1" });
  const file = page.query.pages[0]?.pageimage;
  if (!file) {
    console.warn(`사진 없음: ${id}`);
    continue;
  }
  const info = await query({
    action: "query",
    titles: `File:${file}`,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "640",
  });
  const ii = info.query.pages[0].imageinfo[0];
  const meta = ii.extmetadata ?? {};
  media[id] = {
    image: ii.thumburl,
    page: ii.descriptionurl,
    artist: stripHtml(meta.Artist?.value) || "알 수 없음",
    license: meta.LicenseShortName?.value ?? "확인 필요",
    licenseUrl: meta.LicenseUrl?.value ?? null,
  };
  console.log(`${id}: ${media[id].license} / ${media[id].artist}`);
}

await writeFile(new URL("../src/data/media.json", import.meta.url), JSON.stringify(media, null, 2) + "\n");
console.log(`저장: ${Object.keys(media).length}종`);
