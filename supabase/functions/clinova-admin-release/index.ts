import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://btp099981-afk.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && origin !== allowedOrigin) return reply({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Sign in as a Clinova administrator first." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const githubToken = Deno.env.get("CLINOVA_GITHUB_RELEASE_TOKEN");
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return reply({ error: "Clinova server configuration is incomplete." }, 503);
    }
    if (!githubToken) {
      return reply({ error: "إعداد النشر غير مكتمل: أضف CLINOVA_GITHUB_RELEASE_TOKEN إلى أسرار Supabase Edge Functions." }, 503);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Your session is invalid. Sign in again." }, 401);

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile, error: profileError } = await adminClient
      .from("clinova_profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError || profile?.role !== "admin") {
      return reply({ error: "Administrator permission required." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirm_release !== true) {
      return reply({ error: "Explicit administrator confirmation is required." }, 400);
    }

    const githubHeaders = {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const refResponse = await fetch(
      "https://api.github.com/repos/btp099981-afk/clinova-access-hub/git/ref/heads/clinova-redesign-staging",
      { headers: githubHeaders },
    );
    if (!refResponse.ok) {
      console.error("Could not read staging ref:", refResponse.status);
      return reply({ error: "تعذر قراءة نسخة التجربة من GitHub. تحقق من صلاحية GitHub token." }, 502);
    }
    const refData = await refResponse.json();
    const stagingSha = refData?.object?.sha;
    if (typeof stagingSha !== "string" || !/^[0-9a-f]{40}$/i.test(stagingSha)) {
      return reply({ error: "GitHub did not return a valid staging commit." }, 502);
    }

    const dispatchResponse = await fetch(
      "https://api.github.com/repos/btp099981-afk/clinova-access-hub/actions/workflows/publish-clinova.yml/dispatches",
      {
        method: "POST",
        headers: { ...githubHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          ref: "main",
          inputs: { confirm_release: "true", expected_staging_sha: stagingSha },
        }),
      },
    );
    if (dispatchResponse.status !== 204) {
      const detail = await dispatchResponse.text();
      console.error("GitHub workflow dispatch failed:", dispatchResponse.status, detail.slice(0, 500));
      return reply({ error: "تعذر إرسال طلب النشر إلى GitHub Actions. تحقق من صلاحية Actions: write للرمز." }, 502);
    }

    return reply({
      accepted: true,
      staging_sha: stagingSha,
      workflow_url: "https://github.com/btp099981-afk/clinova-access-hub/actions/workflows/publish-clinova.yml",
      message: "Release request accepted. Publication occurs only if the exact approved candidate passes all checks.",
    }, 202);
  } catch (error) {
    console.error("clinova-admin-release error:", error);
    return reply({ error: "Unexpected server error while requesting release." }, 500);
  }
});
