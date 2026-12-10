import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://btp099981-afk.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);
const corsHeadersFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin)
    ? origin
    : "https://btp099981-afk.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeadersFor(origin), "Content-Type": "application/json" },
});
const clean = (v: unknown, max = 500) => String(v ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const freeLicense = (v: string) => /^(public domain|cc0|cc by(?:-sa)?(?:\s|$))/i.test(v.trim());
const uuid = (v: unknown): v is string => typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const metaText = (m: any, k: string) => clean(m?.[k]?.value, 1000);

// Enforce the image limit while streaming, before buffering an untrusted response.
const readBounded = async (res: Response, maxBytes = 8 * 1024 * 1024) => {
  const declared = Number(res.headers.get("content-length") || 0);
  if (declared > maxBytes) throw new Error("Image must be 8 MB or smaller.");
  if (!res.body) throw new Error("Image response was empty.");
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Image must be 8 MB or smaller.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.byteLength; }
  return output;
};

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed." }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }
  const respond = (body: unknown, status = 200) => reply(body, status, origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersFor(origin) });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return respond({ error: "Sign in as a Clinova administrator first." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return respond({ error: "Supabase Edge Function secrets are incomplete." }, 500);

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await userClient.auth.getUser(token);
    if (authError || !auth.user) return respond({ error: "Your session is invalid. Sign in again." }, 401);
    const { data: profile } = await userClient.from("clinova_profiles").select("role").eq("id", auth.user.id).maybeSingle();
    if (profile?.role !== "admin") return respond({ error: "Administrator permission required." }, 403);

    const body = await req.json();
    const lessonId = body?.lessonId;
    const action = body?.action;
    if (!uuid(lessonId)) return respond({ error: "A valid lesson is required." }, 400);
    if (!["search", "import", "generate"].includes(action)) return respond({ error: "Unsupported action." }, 400);
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: lesson } = await admin.from("clinova_learning_lessons")
      .select("id,title,content").eq("id", lessonId).maybeSingle();
    if (!lesson) return respond({ error: "Lesson not found." }, 404);
    const visibility = body.visibility === "preview" ? "preview" : "paid";
    const sortOrder = Math.max(0, Math.min(9999, Math.trunc(Number(body.sortOrder) || 1)));

    if (action === "search") {
      const query = clean(body.query, 140);
      if (query.length < 2) return respond({ error: "Enter at least two characters to search." }, 400);
      const params = new URLSearchParams({
        action: "query", generator: "search", gsrsearch: "filetype:bitmap " + query,
        gsrnamespace: "6", gsrlimit: "12", prop: "imageinfo", iiprop: "url|extmetadata",
        iiurlwidth: "720", format: "json", formatversion: "2",
      });
      const res = await fetch("https://commons.wikimedia.org/w/api.php?" + params, { headers: { "User-Agent": "ClinovaMedicalMedia/1.0 (medical education)" } });
      if (!res.ok) return respond({ error: "Wikimedia Commons search is temporarily unavailable." }, 502);
      const payload = await res.json();
      const pages = Array.isArray(payload?.query?.pages) ? payload.query.pages : [];
      const results = pages.flatMap((p: any) => {
        const info = p?.imageinfo?.[0], m = info?.extmetadata || {}, license = metaText(m, "LicenseShortName");
        const imageUrl = info?.thumburl || info?.url;
        const pageUrl = info?.descriptionurl || "";
        try {
          if (!imageUrl || !pageUrl || !freeLicense(license) ||
              new URL(imageUrl).hostname !== "upload.wikimedia.org" ||
              new URL(pageUrl).hostname !== "commons.wikimedia.org") return [];
        } catch { return []; }
        return [{
          title: clean(String(p.title || "").replace(/^File:/i, ""), 180),
          imageUrl, pageUrl, license, artist: metaText(m, "Artist"),
          credit: metaText(m, "Credit") || "Wikimedia Commons",
        }];
      });
      return respond({ results: results.slice(0, 8) });
    }

    const save = async (bytes: Uint8Array, mime: "image/jpeg" | "image/png" | "image/webp",
      alt: string, caption: string, attribution: string) => {
      if (!bytes.length || bytes.length > 8 * 1024 * 1024) throw new Error("Image must be 8 MB or smaller.");
      const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
      const path = lessonId + "/" + crypto.randomUUID() + "." + ext;
      const up = await admin.storage.from("clinova-learning-media").upload(path, bytes, {
        contentType: mime, cacheControl: "3600", upsert: false,
      });
      if (up.error) throw new Error("Storage upload failed: " + up.error.message);
      const ins = await admin.from("clinova_learning_media").insert({
        lesson_id: lessonId, storage_path: path, alt_text: alt, caption: caption || null,
        source_attribution: attribution || null, visibility, sort_order: sortOrder, is_published: false,
      }).select("id").single();
      if (ins.error) {
        await admin.storage.from("clinova-learning-media").remove([path]);
        throw new Error("Could not save image details: " + ins.error.message);
      }
      return { id: ins.data.id, storage_path: path, is_published: false, visibility };
    };

    if (action === "import") {
      let imageUrl: URL, pageUrl: URL;
      try {
        imageUrl = new URL(String(body.imageUrl || ""));
        pageUrl = new URL(String(body.pageUrl || ""));
      } catch { return respond({ error: "Choose an image from the search results." }, 400); }
      if (imageUrl.protocol !== "https:" || imageUrl.hostname !== "upload.wikimedia.org" ||
          pageUrl.protocol !== "https:" || pageUrl.hostname !== "commons.wikimedia.org" ||
          !pageUrl.pathname.startsWith("/wiki/File:")) {
        return respond({ error: "Only Wikimedia Commons images can be imported." }, 400);
      }
      const title = decodeURIComponent(pageUrl.pathname.slice("/wiki/".length));
      const params = new URLSearchParams({
        action: "query", titles: title, prop: "imageinfo", iiprop: "url|extmetadata",
        iiurlwidth: "720", format: "json", formatversion: "2",
      });
      const verify = await fetch("https://commons.wikimedia.org/w/api.php?" + params, { headers: { "User-Agent": "ClinovaMedicalMedia/1.0 (medical education)" } });
      if (!verify.ok) return respond({ error: "Could not verify the image licence." }, 502);
      const p = (await verify.json())?.query?.pages?.[0];
      const info = p?.imageinfo?.[0], m = info?.extmetadata || {}, license = metaText(m, "LicenseShortName");
      if (!p || p.missing || !freeLicense(license) || ![info?.url, info?.thumburl].includes(imageUrl.href)) {
        return respond({ error: "The source or licence could not be verified." }, 400);
      }
      const res = await fetch(imageUrl.href, { redirect: "error" });
      if (!res.ok) return respond({ error: "The source image could not be downloaded." }, 502);
      const mime = (res.headers.get("content-type") || "").split(";")[0].toLowerCase();
      if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) return respond({ error: "Unsupported image format." }, 415);
      const bytes = await readBounded(res);
      const attribution = [metaText(m, "Artist"), license, metaText(m, "LicenseUrl"), info.descriptionurl || pageUrl.href]
        .filter(Boolean).join(" · ");
      const saved = await save(bytes, mime as "image/jpeg" | "image/png" | "image/webp",
        clean(body.alt || String(p.title || "").replace(/^File:/i, ""), 180) || "Medical teaching image",
        clean(body.caption, 300) || "Review image and clinical context before publication.", attribution);
      return respond({ success: true, media: saved, message: "Image imported as a draft. Review attribution before publishing." });
    }

    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return respond({ error: "AI image generation is not configured on the server." }, 503);
    const prompt = [
      "Create one accurate medical education illustration for a professional medical learning platform.",
      "LESSON TITLE: " + clean(lesson.title, 180),
      "LESSON CONTEXT: " + clean(body.context, 2400),
      "Choose a clinically relevant anatomy, physiology, diagnostic concept, examination, or medical schematic.",
      "Clinically plausible details; clean textbook composition; restrained navy and cyan accents; light background.",
      "No words, labels, logos, watermark, identifiable patient, or decorative filler. Educational only, not diagnostic.",
    ].join("\n");
    const generated = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-image-1", prompt, n: 1, size: "1536x1024", quality: "low", output_format: "webp" }),
    });
    const image = await generated.json();
    if (!generated.ok) return respond({ error: image?.error?.message || "Image generation failed." }, 502);
    const b64 = image?.data?.[0]?.b64_json;
    if (!b64) return respond({ error: "Image provider returned no image data." }, 502);
    if (b64.length > Math.ceil((8 * 1024 * 1024) / 3) * 4) return respond({ error: "Generated image exceeds the 8 MB limit." }, 502);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const saved = await save(bytes, "image/webp",
      "Medical teaching illustration: " + clean(lesson.title, 160),
      "AI-generated illustration. Review anatomical accuracy before publication.",
      "AI-generated with OpenAI; editor review required.");
    return respond({ success: true, media: saved, message: "AI illustration saved as a draft. Review it before publishing." });
  } catch (e) {
    return respond({ error: e instanceof Error ? e.message : "Unexpected medical media error." }, 500);
  }
});
