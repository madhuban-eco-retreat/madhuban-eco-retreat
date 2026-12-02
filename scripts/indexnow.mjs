#!/usr/bin/env node
/**
 * Tells Bing, Yandex and other IndexNow engines about new or changed pages, so
 * they (and Bing-fed AI answers such as ChatGPT search and Copilot) pick them
 * up in hours instead of weeks.
 *
 *   node scripts/indexnow.mjs                 # every URL in the live sitemap
 *   node scripts/indexnow.mjs /day-outing /resorts-near-bhopal   # just these
 *
 * The key file public/fda6e8f33551c1af1517796125c5c400.txt must stay deployed: engines
 * fetch it to confirm the request really comes from this site.
 */
const HOST = "www.madhubanecoretreat.com";
const SITE = `https://${HOST}`;
const KEY = "fda6e8f33551c1af1517796125c5c400";

async function sitemapUrls() {
  const res = await fetch(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap.xml returned ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

const args = process.argv.slice(2);
const urlList = args.length ? args.map((p) => (p.startsWith("http") ? p : `${SITE}${p.startsWith("/") ? p : `/${p}`}`)) : await sitemapUrls();

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urlList.slice(0, 10000) }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URL(s)`);
if (res.status >= 400) process.exit(1);
