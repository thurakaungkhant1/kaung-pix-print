import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Unguessable link id: 20 characters from a cryptographic random source (100 bits).
const slug = (n = 20) => {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789"; // 32 symbols, so byte & 31 is unbiased
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  let s = "";
  for (let i = 0; i < n; i++) s += chars[bytes[i] & 31];
  return s;
};

// The gift stores only the uploader's own storage path; viewers get a short-lived link per view.
const ownImagePath = (body: any, userId: string): string | null => {
  let path: string | null = typeof body?.image_path === "string" ? body.image_path : null;
  if (!path && typeof body?.image_url === "string") {
    const m = body.image_url.match(/\/object\/sign\/ai-uploads\/([^?]+)/);
    if (m) path = decodeURIComponent(m[1]);
  }
  if (!path) return null;
  if (path.length > 300 || path.includes("..") || !path.startsWith(`${userId}/`)) return null;
  return path;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Missing auth" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = await req.json();
    const message: string = (body?.message ?? "").toString().trim();
    const imagePath = ownImagePath(body, user.id);
    if ((body?.image_path || body?.image_url) && !imagePath) {
      return new Response(JSON.stringify({ error: "Invalid image" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const styleIndex: number = Number(body?.style_index ?? 0);
    if (!message && !imagePath) {
      return new Response(JSON.stringify({ error: "Provide message or image" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (message.length > 1000) return new Response(JSON.stringify({ error: "Message too long" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (styleIndex < 0 || styleIndex > 9) return new Response(JSON.stringify({ error: "Invalid style index" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    let s = slug();
    for (let i = 0; i < 5; i++) {
      const { data: exists } = await admin.from("ai_gift_links").select("id").eq("slug", s).maybeSingle();
      if (!exists) break;
      s = slug();
    }

    const { data: row, error } = await admin.from("ai_gift_links").insert({
      user_id: user.id,
      slug: s,
      payload: { message, image_path: imagePath, image_url: null, style_index: styleIndex },
      status: "approved",
      cost_coins: 0,
    }).select().single();
    if (error) throw error;

    return new Response(JSON.stringify({ success: true, link: row }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
