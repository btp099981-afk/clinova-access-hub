type Feed = { source: string; source_domain: string; hosts: string[]; url: string };
type Article = { title: string; summary: string; url: string; source: string; source_domain: string; published_at: string };

const allowedOrigin = "https://btp099981-afk.github.io";
const allowedOrigins = new Set([allowedOrigin, "http://127.0.0.1:8000", "http://localhost:8000"]);
function corsHeadersFor(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
const FEEDS: Feed[] = [
  { source: "National Institutes of Health (NIH)", source_domain: "nih.gov", hosts: ["nih.gov"], url: "https://www.nih.gov/news-releases/feed.xml" },
  { source: "Centers for Disease Control and Prevention (CDC)", source_domain: "cdc.gov", hosts: ["cdc.gov", "tools.cdc.gov"], url: "https://tools.cdc.gov/api/v2/resources/media/132608.rss" },
  { source: "U.S. Food and Drug Administration (FDA)", source_domain: "fda.gov", hosts: ["fda.gov"], url: "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/press-releases/rss.xml" },
];

function decodeEntities(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function tag(block: string, name: string): string {
  const escaped = name.replace(/[.*+?^$|()[\]\\]/g, "\\$&");
  const match = block.match(new RegExp("<" + escaped + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + escaped + ">", "i"));
  return match ? decodeEntities(match[1]).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
}
function parseFeed(xml: string, feed: Feed): Article[] {
  const items = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)];
  return items.map((match): Article | null => {
    const block = match[1], title = tag(block, "title");
    const rawLink = tag(block, "link") || tag(block, "guid");
    const description = tag(block, "description") || tag(block, "content:encoded");
    const dateText = tag(block, "pubDate") || tag(block, "dc:date");
    let url = "";
    try {
      const parsed = new URL(rawLink, feed.url);
      const hostAllowed = feed.hosts.some((host) => parsed.hostname === host || parsed.hostname.endsWith("." + host));
      if (parsed.protocol === "https:" && hostAllowed) url = parsed.href;
    } catch { /* Ignore malformed feed links. */ }
    const publishedAt = dateText ? new Date(dateText) : null;
    if (!title || !url || !publishedAt || Number.isNaN(publishedAt.getTime())) return null;
    return { title: title.slice(0, 240), summary: description.slice(0, 420), url, source: feed.source, source_domain: feed.source_domain, published_at: publishedAt.toISOString() };
  }).filter((item): item is Article => item !== null);
}
function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeadersFor(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, stale-while-revalidate=900" } });
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed." }, 403, null);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersFor(origin) });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  const results = await Promise.allSettled(FEEDS.map(async (feed) => {
    const response = await fetch(feed.url, {
      headers: { "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8", "User-Agent": "ClinovaHealthNews/1.0 (+https://btp099981-afk.github.io/clinova-access-hub/)" },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw new Error(feed.source + " returned HTTP " + response.status);
    return { feed, items: parseFeed(await response.text(), feed) };
  }));
  const articles: Article[] = [];
  const sources: Array<{source:string;status:string;items:number}> = [];
  for (let i = 0; i < results.length; i++) {
    const result = results[i], feed = FEEDS[i];
    if (result.status === "fulfilled") {
      articles.push(...result.value.items);
      sources.push({ source: feed.source, status: "ok", items: result.value.items.length });
    } else {
      sources.push({ source: feed.source, status: "unavailable", items: 0 });
      console.warn("Health news feed unavailable:", feed.source, String(result.reason));
    }
  }
  const unique = [...new Map(articles.map((item) => [item.url, item])).values()]
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at)).slice(0, 36);
  if (!unique.length) return json({ articles: [], sources, updated_at: new Date().toISOString(), error: "All official news feeds are temporarily unavailable. Please retry later." }, 503, origin);
  return json({ articles: unique, sources, updated_at: new Date().toISOString(), attribution: "Headlines and brief excerpts are provided by the original publishers. Open the source article for the full report." }, 200, origin);
});