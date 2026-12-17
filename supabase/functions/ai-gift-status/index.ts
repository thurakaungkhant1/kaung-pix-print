import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug")?.trim();
    if (!slug) {
      return new Response(JSON.stringify({ status: "invalid", reason: "Missing slug" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const { data, error } = await admin
      .from("ai_gift_links")
      .select("slug, status, payload, created_at")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return new Response(JSON.stringify({ status: "not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Never expose payload for non-approved links.
    if (data.status !== "approved") {
      return new Response(JSON.stringify({ status: data.status }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Images are signed per view for one hour, so a removed gift stops showing its image.
    const stored = (data.payload ?? {}) as Record<string, unknown>;
    let path = typeof stored.image_path === "string" ? stored.image_path : null;
    if (!path && typeof stored.image_url === "string") {
      const m = stored.image_url.match(/\/object\/sign\/ai-uploads\/([^?]+)/);
      if (m) path = decodeURIComponent(m[1]);
    }
    let imageUrl = typeof stored.image_url === "string" ? stored.image_url : null;
    if (path) {
      const { data: signed } = await admin.storage.from("ai-uploads").createSignedUrl(path, 60 * 60);
      imageUrl = signed?.signedUrl ?? null;
    }
    const payload = { message: stored.message ?? "", style_index: stored.style_index ?? 0, image_url: imageUrl };
    return new Response(
      JSON.stringify({ status: "approved", slug: data.slug, payload, created_at: data.created_at }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ status: "error", reason: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
